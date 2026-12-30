const API_BASE_URL = '/api';

async function request(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

export function getApiHealth() {
  return request('/health');
}

export function getDatabaseHealth() {
  return request('/health/database');
}