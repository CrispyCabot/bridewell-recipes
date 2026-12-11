import { getConfig } from '../config.js';
import { clearSessionToken, sessionToken } from '../auth/session.js';
import { ApiError } from './ApiError.js';

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = sessionToken();
  const res = await fetch(`${getConfig().apiUrl}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } };
    if (res.status === 401 && token !== null) {
      clearSessionToken();
      window.location.assign(`/sign-in?next=${encodeURIComponent(window.location.pathname)}`);
    }
    throw new ApiError(res.status, body.error?.code ?? 'request_failed', body.error?.message ?? 'Something went wrong. Please try again.');
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.');

export async function apiBytes(path: string, body: unknown): Promise<ArrayBuffer> {
  const token = sessionToken();
  const res = await fetch(`${getConfig().apiUrl}${path}`, {
    method: 'POST',
    headers: { ...(token === null ? {} : { Authorization: `Bearer ${token}` }), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new ApiError(res.status, 'request_failed', 'The preview could not be made.');
  return res.arrayBuffer();
}
