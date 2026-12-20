export const SEVERITY_OPTIONS = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'];
export const STATUS_OPTIONS = ['Open', 'Investigating', 'Mitigated', 'Resolved'];
export const ENVIRONMENT_OPTIONS = ['production', 'staging', 'development'];

export const SEVERITY_META = {
  'SEV-1': { label: 'Critical', className: 'sev-1' },
  'SEV-2': { label: 'High', className: 'sev-2' },
  'SEV-3': { label: 'Medium', className: 'sev-3' },
  'SEV-4': { label: 'Low', className: 'sev-4' },
};

export const STATUS_META = {
  Open: { className: 'status-open' },
  Investigating: { className: 'status-investigating' },
  Mitigated: { className: 'status-mitigated' },
  Resolved: { className: 'status-resolved' },
};

export function formatRelativeTime(isoDate) {
  if (!isoDate) return '—';
  const diffSeconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(isoDate).toLocaleDateString();
}

export function formatDateTime(isoDate) {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

export function shortIncidentId(id) {
  if (!id) return 'INC';
  return `INC-${String(id).slice(-5).toUpperCase()}`;
}
