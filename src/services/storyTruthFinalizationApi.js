// C:\HDUD_DATA\hdud-web-app\src\services\storyTruthFinalizationApi.js

const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('hdud_token') || localStorage.getItem('token') || '';
}

async function requestJson(path, options = {}) {
  const token = getToken();
  const headers = {
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const err = new Error(data?.error || 'Falha na requisição.');
    err.status = response.status;
    err.payload = data;
    throw err;
  }

  return data;
}

export function getStoryTruthFinalization(storyId) {
  return requestJson(`/api/stories/${storyId}/truth-finalization`);
}

export function rebuildStoryTruthFinalization(storyId) {
  return requestJson(`/api/stories/${storyId}/truth-finalization/rebuild`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
