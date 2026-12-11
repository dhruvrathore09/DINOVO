export class ApiError extends Error {
  status: number;
  details?: Array<{ path: string; message: string }>;

  constructor(
    status: number,
    message: string,
    details?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${API_BASE}${path}`;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(resolveApiUrl(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const fallbackMessage =
      response.status >= 500 && !payload?.error
        ? 'Backend server is not running or PostgreSQL is not connected yet. Configure server/.env and run the backend server.'
        : 'Unable to complete request.';
    throw new ApiError(
      response.status,
      payload?.error || fallbackMessage,
      payload?.details
    );
  }

  return payload as T;
}
