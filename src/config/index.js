import { API_BASE } from '../config';

export function networkMessage(error) {
  if (error instanceof TypeError) {
    return 'Cannot reach API. Ensure backend is running.';
  }
  return error.message || 'Something went wrong';
}

export async function request(path, { token, ...options } = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        throw new Error('API server is not running.');
      }
      throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
  } catch (error) {
    throw new Error(networkMessage(error));
  }
}