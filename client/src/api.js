// Empty = same website as the app (one-service hosting). Set VITE_API_URL when the server is hosted separately.
export const API = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function call(path, options, tokenKey, onExpired) {
  const token = localStorage.getItem(tokenKey);
  const res = await fetch(API + '/api' + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: options.body && JSON.stringify(options.body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) onExpired();
  if (!res.ok) throw Object.assign(new Error(data.message || 'Cannot reach the server. Is the backend running?'), { code: data.code, status: res.status });
  return data;
}

export const api = (path, options = {}) => call(path, options, 'token', () => {
  localStorage.removeItem('token');
  window.location.href = '/login';
});

// The admin panel has its own login and its own token
export const adminApi = (path, options = {}) => call('/admin' + path, options, 'adminToken', () => {
  localStorage.removeItem('adminToken');
  window.location.reload();
});

// Photos are protected, so they are fetched with the login token and shown from memory
export async function fetchPhoto(path, tokenKey = 'token') {
  const res = await fetch(API + '/api' + path, { headers: { Authorization: 'Bearer ' + localStorage.getItem(tokenKey) } });
  if (!res.ok) throw new Error('Photo not available');
  return URL.createObjectURL(await res.blob());
}
