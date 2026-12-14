import { session } from '../auth/session';

/**
 * Base URL of the API, from VITE_API_URL. On another device of the local network (a phone on
 * the same Wi-Fi, opening http://192.168.x.x:5173), "localhost" would be the phone itself: the
 * API is on the computer that served the page, so its address is used instead. Online, the API is
 * under the same address as the page, and VITE_API_URL is just a path ("/api").
 */
export function apiUrl(configured: string, pageHost: string): string {
  if (configured.startsWith('/')) return configured.replace(/\/$/, '');
  const url = new URL(configured);
  const local = (host: string) => host === 'localhost' || host === '127.0.0.1';
  if (local(url.hostname) && pageHost && !local(pageHost)) url.hostname = pageHost;
  return url.toString().replace(/\/$/, '');
}

export const API_URL = apiUrl(import.meta.env.VITE_API_URL ?? 'http://localhost:3000', window.location.hostname);

/** Error returned by the API: HTTP status plus the message the API sent. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * The single function that talks to the API. The generated client (orval) calls it for every route.
 * It adds the base URL and the access token, parses JSON and turns error statuses into ApiError.
 */
export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = session.getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${url}`, { ...options, headers });
  const text = await response.text();
  const body: unknown = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    if (response.status === 401 && token) session.clear();
    const message = (body as { message?: unknown } | undefined)?.message;
    throw new ApiError(
      response.status,
      Array.isArray(message) ? message.join('; ') : String(message ?? response.statusText),
    );
  }
  return body as T;
}
