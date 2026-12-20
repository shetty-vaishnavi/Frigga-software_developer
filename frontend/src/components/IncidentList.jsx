import { ChevronLeft, ChevronRight, Inbox, MessageSquare, ListChecks } from 'lucide-react';
import {
  STATUS_META,
  formatDuration,
  formatRelativeTime,
  shortIncidentId,
} from '../utils/formatters';

export default function IncidentList({
  incidents,
  pagination,
  isLoading,
  selectedId,
  hasActiveFilters,
  onSelect,
  onPageChange,
  onClearFilters,
  onReportNew,
}) {
  if (isLoading) {
    return (
      <div className="list-loading">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="skeleton-row" />
        ))}
      </div>
    );
  }

  if (!incidents.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <Inbox size={26} />
        </div>
        <h3>{hasActiveFilters ? 'No matching incidents found' : 'No incidents recorded yet'}</h3>
        <p>
          {hasActiveFilters
            ? 'Try adjusting your search query or clearing active filters.'
            : 'Report your first cloud incident to start tracking timelines, MTTR, and postmortems.'}
        </p>
        <div className="empty-actions">
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
              Clear filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onReportNew}>
              Report Incident
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="table-wrap">
        <table className="incident-table">
          <thead>
            <tr>
              <th>Incident</th>
              <th>Service</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Owner</th>
              <th>Activity</th>
              <th>Duration / Age</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => {
              const isSelected = selectedId === incident._id;
              const openTasks = (incident.actionItems || []).filter((item) => !item.completed).length;
              const totalTasks = (incident.actionItems || []).length;
              const statusClass = STATUS_META[incident.status]?.className || 'status-open';

              return (
                <tr
                  key={incident._id}
                  className={isSelected ? 'row-selected' : ''}
                  onClick={() => onSelect(incident)}
                >
                  <td>
                    <div className="cell-title-wrap">
                      <span className="incident-id">{shortIncidentId(incident._id)}</span>
                      <span className="incident-title">{incident.title}</span>
                    </div>
                  </td>
                  <td>
                    <div className="cell-service">
                      <code className="service-code">{incident.service}</code>
                      <span className={`env-tag env-${incident.environment}`}>
                        {incident.environment}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-sev ${incident.severity.toLowerCase()}`}>
                      {incident.severity}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-status ${statusClass}`}>{incident.status}</span>
                  </td>
                  <td className="muted-cell">{incident.owner || 'On-Call'}</td>
                  <td>
                    <div className="activity-pills">
                      <span title="Timeline updates" className="mini-stat">
                        <MessageSquare size={13} /> {incident.timeline?.length || 0}
                      </span>
                      {totalTasks > 0 && (
                        <span
                          title={`${openTasks} pending of ${totalTasks} action items`}
                          className={`mini-stat ${openTasks === 0 ? 'tasks-done' : ''}`}
                        >
                          <ListChecks size={13} /> {totalTasks - openTasks}/{totalTasks}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="muted-cell nowrap">
                    {incident.status === 'Resolved' && incident.durationMinutes ? (
                      <span title="Resolved MTTR">MTTR {formatDuration(incident.durationMinutes)}</span>
                    ) : (
                      <span title="Created">{formatRelativeTime(incident.createdAt)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} incidents)
          </span>
          <div className="pagination-btns">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              <ChevronLeft size={15} /> Prev
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
