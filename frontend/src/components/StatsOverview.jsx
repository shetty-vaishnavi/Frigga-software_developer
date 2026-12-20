import { AlertTriangle, CheckCircle2, Clock, Flame, ListChecks, Server } from 'lucide-react';
import { SEVERITY_OPTIONS, formatDuration } from '../utils/formatters';

export default function StatsOverview({ stats, onQuickFilter }) {
  if (!stats) {
    return (
      <section className="stats-section" aria-label="Operational metrics loading">
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="kpi-card skeleton-card" />
          ))}
        </div>
      </section>
    );
  }

  const total = stats.total || 0;

  return (
    <section className="stats-section" aria-label="Operational metrics">
      <div className="kpi-grid">
        <button
          type="button"
          className="kpi-card kpi-clickable"
          onClick={() => onQuickFilter({ status: 'active', severity: 'all' })}
        >
          <div className="kpi-top">
            <span className="kpi-label">Active Incidents</span>
            <span className="kpi-icon icon-amber">
              <AlertTriangle size={17} />
            </span>
          </div>
          <div className="kpi-value">{stats.openCount}</div>
          <div className="kpi-meta">{total} total tracked</div>
        </button>

        <button
          type="button"
          className="kpi-card kpi-clickable"
          onClick={() => onQuickFilter({ severity: 'SEV-1', status: 'active' })}
        >
          <div className="kpi-top">
            <span className="kpi-label">Critical (SEV-1)</span>
            <span className="kpi-icon icon-red">
              <Flame size={17} />
            </span>
          </div>
          <div className="kpi-value">{stats.criticalActiveCount}</div>
          <div className="kpi-meta">Unresolved critical alerts</div>
        </button>

        <button
          type="button"
          className="kpi-card kpi-clickable"
          onClick={() => onQuickFilter({ status: 'Resolved', severity: 'all' })}
        >
          <div className="kpi-top">
            <span className="kpi-label">Avg. MTTR</span>
            <span className="kpi-icon icon-indigo">
              <Clock size={17} />
            </span>
          </div>
          <div className="kpi-value">{formatDuration(stats.avgMttrMinutes)}</div>
          <div className="kpi-meta">
            {stats.resolvedCount} resolved &bull; {stats.openActionItems} open tasks
          </div>
        </button>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Resolution Rate</span>
            <span className="kpi-icon icon-green">
              <CheckCircle2 size={17} />
            </span>
          </div>
          <div className="kpi-value">
            {total > 0 ? `${Math.round((stats.resolvedCount / total) * 100)}%` : '0%'}
          </div>
          <div className="kpi-meta">
            <ListChecks size={13} className="inline-icon" /> {stats.openActionItems} pending action items
          </div>
        </div>
      </div>

      <div className="insights-grid">
        <div className="panel compact-panel">
          <div className="panel-title-row">
            <h2 className="panel-title">Severity Breakdown</h2>
            <span className="panel-hint">Click to filter</span>
          </div>
          <div className="severity-bars">
            {SEVERITY_OPTIONS.map((sev) => {
              const count = stats.bySeverity?.[sev] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <button
                  key={sev}
                  type="button"
                  className="bar-row"
                  onClick={() => onQuickFilter({ severity: sev })}
                >
                  <span className={`badge badge-sev ${sev.toLowerCase()}`}>{sev}</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill fill-${sev.toLowerCase()}`}
                      style={{ width: `${Math.max(pct, count > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                  <span className="bar-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="panel compact-panel">
          <div className="panel-title-row">
            <h2 className="panel-title">Most Affected Services</h2>
            <Server size={15} className="muted-icon" />
          </div>
          {stats.topServices?.length > 0 ? (
            <div className="service-list">
              {stats.topServices.map((item) => (
                <button
                  key={item.service}
                  type="button"
                  className="service-chip-row"
                  onClick={() => onQuickFilter({ search: item.service })}
                >
                  <code className="service-name">{item.service}</code>
                  <span className="service-counts">
                    {item.active > 0 && (
                      <span className="active-pill">{item.active} active</span>
                    )}
                    <span className="total-pill">{item.total} total</span>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted-copy">No services reported yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
