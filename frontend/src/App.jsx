import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addActionItem,
  addTimelineNote,
  createIncident,
  deleteActionItem,
  deleteIncident,
  fetchHealth,
  fetchIncidents,
  fetchStats,
  toggleActionItem,
  updateIncident,
} from './api/incidentApi';
import Header from './components/Header';
import StatsOverview from './components/StatsOverview';
import FilterBar from './components/FilterBar';
import IncidentList from './components/IncidentList';
import IncidentModal from './components/IncidentModal';
import IncidentDetail from './components/IncidentDetail';
import ConfirmDialog from './components/ConfirmDialog';
import Toast from './components/Toast';

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  severity: 'all',
  environment: 'all',
  sort: 'newest',
  page: 1,
  limit: 8,
};

export default function App() {
  const [health, setHealth] = useState(null);
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [modalState, setModalState] = useState({ open: false, mode: 'create', data: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (deleteTarget) setDeleteTarget(null);
        else if (modalState.open) setModalState({ open: false, mode: 'create', data: null });
        else if (selectedIncident) setSelectedIncident(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, modalState.open, selectedIncident]);

  const loadHealthAndStats = useCallback(async () => {
    try {
      const [healthRes, statsRes] = await Promise.all([fetchHealth(), fetchStats()]);
      setHealth(healthRes);
      setStats(statsRes.data);
    } catch (err) {
      setHealth({ status: 'degraded', database: 'unreachable' });
      setErrorBanner(err.message || 'Unable to reach CloudPulse API.');
    }
  }, []);

  const loadIncidents = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetchIncidents({
        search: debouncedSearch,
        status: filters.status,
        severity: filters.severity,
        environment: filters.environment,
        sort: filters.sort,
        page: filters.page,
        limit: filters.limit,
      });
      setIncidents(res.data || []);
      setPagination(res.pagination || null);
      setErrorBanner('');
    } catch (err) {
      setErrorBanner(err.message || 'Failed to load incidents.');
    } finally {
      setLoadingList(false);
    }
  }, [
    debouncedSearch,
    filters.status,
    filters.severity,
    filters.environment,
    filters.sort,
    filters.page,
    filters.limit,
  ]);

  useEffect(() => {
    loadHealthAndStats();
  }, [loadHealthAndStats]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([loadHealthAndStats(), loadIncidents()]);
    setRefreshing(false);
  };

  const syncUpdatedIncident = (updated) => {
    setSelectedIncident(updated);
    setIncidents((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
    loadHealthAndStats();
  };

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
  };

  const handleQuickFilter = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));
    if (patch.search !== undefined) {
      setDebouncedSearch(patch.search);
    }
  };

  const handleSaveIncident = async (payload) => {
    if (modalState.mode === 'edit' && modalState.data) {
      const res = await updateIncident(modalState.data._id, payload);
      syncUpdatedIncident(res.data);
      notify('Incident updated successfully.');
    } else {
      const res = await createIncident(payload);
      setSelectedIncident(res.data);
      notify('New incident reported.');
      await loadHealthAndStats();
      await loadIncidents();
    }
    setModalState({ open: false, mode: 'create', data: null });
  };

  const handleStatusChange = async (id, nextStatus) => {
    try {
      const res = await updateIncident(id, { status: nextStatus });
      syncUpdatedIncident(res.data);
      notify(`Incident marked as ${nextStatus}.`);
    } catch (err) {
      notify(err.message || 'Could not update status.', 'error');
    }
  };

  const handleAddNote = async (id, data) => {
    try {
      const res = await addTimelineNote(id, data);
      syncUpdatedIncident(res.data);
      notify('Timeline note added.');
    } catch (err) {
      notify(err.message || 'Could not post note.', 'error');
    }
  };

  const handleAddActionItem = async (id, data) => {
    try {
      const res = await addActionItem(id, data);
      syncUpdatedIncident(res.data);
      notify('Action item added.');
    } catch (err) {
      notify(err.message || 'Could not add action item.', 'error');
    }
  };

  const handleToggleActionItem = async (id, itemId, completed) => {
    try {
      const res = await toggleActionItem(id, itemId, completed);
      syncUpdatedIncident(res.data);
    } catch (err) {
      notify(err.message || 'Could not update action item.', 'error');
    }
  };

  const handleDeleteActionItem = async (id, itemId) => {
    try {
      const res = await deleteActionItem(id, itemId);
      syncUpdatedIncident(res.data);
      notify('Action item removed.');
    } catch (err) {
      notify(err.message || 'Could not remove action item.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteIncident(deleteTarget._id);
      if (selectedIncident?._id === deleteTarget._id) {
        setSelectedIncident(null);
      }
      setDeleteTarget(null);
      notify('Incident deleted.');
      await Promise.all([loadHealthAndStats(), loadIncidents()]);
    } catch (err) {
      notify(err.message || 'Could not delete incident.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.severity !== 'all' ||
    filters.environment !== 'all';

  return (
    <div className="app-shell">
      <Header
        health={health}
        onRefresh={refreshAll}
        isRefreshing={refreshing}
        onNewIncident={() => setModalState({ open: true, mode: 'create', data: null })}
      />

      <main className="main-content">
        {errorBanner && (
          <div className="banner-error" role="alert">
            <span>{errorBanner}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={refreshAll}>
              Retry
            </button>
          </div>
        )}

        <StatsOverview stats={stats} onQuickFilter={handleQuickFilter} />

        <section className="panel board-panel" aria-label="Incidents list">
          <div className="board-header">
            <div>
              <h2 className="panel-title">Incident Queue</h2>
              <p className="panel-hint">
                Select any incident to update status, add timeline notes, track action items, or
                export a Markdown postmortem.
              </p>
            </div>
          </div>

          <FilterBar
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />

          <IncidentList
            incidents={incidents}
            pagination={pagination}
            isLoading={loadingList}
            selectedId={selectedIncident?._id}
            hasActiveFilters={hasActiveFilters}
            onSelect={setSelectedIncident}
            onPageChange={(page) => handleFilterChange({ page })}
            onClearFilters={handleResetFilters}
            onReportNew={() => setModalState({ open: true, mode: 'create', data: null })}
          />
        </section>
      </main>

      <footer className="app-footer">
        CloudPulse &bull; Built with MongoDB, Express, React &amp; Node.js
      </footer>

      <IncidentModal
        isOpen={modalState.open}
        mode={modalState.mode}
        initialData={modalState.data}
        onClose={() => setModalState({ open: false, mode: 'create', data: null })}
        onSubmit={handleSaveIncident}
      />

      <IncidentDetail
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onEdit={(inc) => setModalState({ open: true, mode: 'edit', data: inc })}
        onDeleteRequest={(inc) => setDeleteTarget(inc)}
        onStatusChange={handleStatusChange}
        onAddNote={handleAddNote}
        onAddActionItem={handleAddActionItem}
        onToggleActionItem={handleToggleActionItem}
        onDeleteActionItem={handleDeleteActionItem}
        onNotify={notify}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete incident?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" along with its timeline and action items?`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isBusy={deleting}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
