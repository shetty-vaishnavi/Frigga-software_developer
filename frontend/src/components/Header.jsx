import { Activity, Plus, RefreshCw } from 'lucide-react';

export default function Header({ health, onRefresh, isRefreshing, onNewIncident }) {
  const isOnline = health?.status === 'ok';

  return (
    <header className="top-header">
      <div className="header-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Activity size={20} strokeWidth={2.4} />
          </div>
          <div>
            <h1 className="brand-title">CloudPulse</h1>
            <p className="brand-subtitle">Incident &amp; Postmortem Tracker</p>
          </div>
        </div>

        <div className="header-actions">
          <div
            className={`health-pill ${isOnline ? 'health-online' : 'health-offline'}`}
            title={
              health
                ? `API: ${health.status} | DB: ${health.database}`
                : 'Checking API connection...'
            }
          >
            <span className="health-dot" />
            <span>{isOnline ? 'API & DB Live' : health ? 'Degraded' : 'Connecting...'}</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh dashboard"
          >
            <RefreshCw size={15} className={isRefreshing ? 'spin' : ''} />
            <span className="hide-sm">Refresh</span>
          </button>

          <button type="button" className="btn btn-primary" onClick={onNewIncident}>
            <Plus size={16} />
            <span>Report Incident</span>
          </button>
        </div>
      </div>
    </header>
  );
}
