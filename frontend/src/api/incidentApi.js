const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.details = payload?.error?.details || null;
    throw error;
  }

  return payload;
}

export function fetchHealth() {
  return request('/health');
}

export function fetchStats() {
  return request('/incidents/stats');
}

export function fetchIncidents(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      query.set(key, String(value));
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return request(`/incidents${suffix}`);
}

export function fetchIncidentById(id) {
  return request(`/incidents/${id}`);
}

export function createIncident(data) {
  return request('/incidents', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateIncident(id, data) {
  return request(`/incidents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteIncident(id) {
  return request(`/incidents/${id}`, {
    method: 'DELETE',
  });
}

export function addTimelineNote(id, data) {
  return request(`/incidents/${id}/timeline`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function addActionItem(id, data) {
  return request(`/incidents/${id}/action-items`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function toggleActionItem(id, itemId, completed) {
  return request(`/incidents/${id}/action-items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  });
}

export function deleteActionItem(id, itemId) {
  return request(`/incidents/${id}/action-items/${itemId}`, {
    method: 'DELETE',
  });
}
