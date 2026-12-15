import { PROGRESS_API_URL } from './config.js';

function endpoint(path) {
  return `${PROGRESS_API_URL.replace(/\/$/, '')}${path}`;
}

function syncHeaders(initData, withJson = false) {
  const headers = {
    accept: 'application/json',
    'x-telegram-init-data': encodeURIComponent(initData || ''),
  };
  if (withJson) headers['content-type'] = 'application/json';
  return headers;
}

async function request(path, initData, options = {}) {
  if (!PROGRESS_API_URL) throw new Error('progress_api_disabled');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(endpoint(path), {
      ...options,
      headers: { ...syncHeaders(initData, Boolean(options.body)), ...(options.headers || {}) },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`progress_api_${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function probeProgressApi() {
  return request('/api/health', '', { method: 'GET' });
}

export async function fetchProgress(initData) {
  return request('/api/progress', initData, { method: 'GET' });
}

export async function pushProgress(initData, progress) {
  return request('/api/progress', initData, {
    method: 'POST',
    body: JSON.stringify({ progress }),
  });
}
