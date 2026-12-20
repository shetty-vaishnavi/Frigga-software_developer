import { Search, X } from 'lucide-react';
import { ENVIRONMENT_OPTIONS, SEVERITY_OPTIONS, STATUS_OPTIONS } from '../utils/formatters';

export default function FilterBar({ filters, onChange, onReset, hasActiveFilters }) {
  return (
    <div className="filter-bar">
      <div className="search-field">
        <Search size={16} className="search-icon" aria-hidden="true" />
        <input
          type="text"
          className="input search-input"
          placeholder="Search title, service, owner, or root cause..."
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value, page: 1 })}
          aria-label="Search incidents"
        />
        {filters.search && (
          <button
            type="button"
            className="clear-search-btn"
            onClick={() => onChange({ search: '', page: 1 })}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="filter-controls">
        <select
          className="select"
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value, page: 1 })}
          aria-label="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active (Unresolved)</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={filters.severity}
          onChange={(e) => onChange({ severity: e.target.value, page: 1 })}
          aria-label="Filter by severity"
        >
          <option value="all">All Severities</option>
          {SEVERITY_OPTIONS.map((sev) => (
            <option key={sev} value={sev}>
              {sev}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={filters.environment}
          onChange={(e) => onChange({ environment: e.target.value, page: 1 })}
          aria-label="Filter by environment"
        >
          <option value="all">All Envs</option>
          {ENVIRONMENT_OPTIONS.map((env) => (
            <option key={env} value={env}>
              {env}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={filters.sort}
          onChange={(e) => onChange({ sort: e.target.value, page: 1 })}
          aria-label="Sort incidents"
        >
          <option value="newest">Newest first</option>
          <option value="severity">Highest severity</option>
          <option value="updated">Recently updated</option>
          <option value="oldest">Oldest first</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            <X size={14} /> Clear
          </button>
        )}
      </div>
    </div>
  );
}
