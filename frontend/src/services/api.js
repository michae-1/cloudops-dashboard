const API_BASE_URL = '/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || data.message || `API request failed: ${response.status}`
    );
  }

  return data;
}

export function getApiHealth() {
  return request('/health');
}

export function getDatabaseHealth() {
  return request('/health/database');
}

export async function getResources() {
  const data = await request('/resources');
  return data.resources;
}

export async function createResource(resource) {
  return request('/resources', {
    method: 'POST',
    body: JSON.stringify(resource),
  });
}

export async function updateResource(id, updates) {
  return request(`/resources/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function deleteResource(id) {
  return request(`/resources/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getMetrics() {
  return request('/metrics');
}
