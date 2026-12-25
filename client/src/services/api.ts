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
const TOKEN_STORAGE_KEY = 'dinovo_session_token';

export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string, rememberMe = true): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    if (rememberMe) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function clearStoredSessionToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function resolveApiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${API_BASE}${path}`;
}

export function warmUpServer(): void {
  fetch(resolveApiUrl('/api/health'), { credentials: 'include' }).catch(() => {
    // ignore background warm-up errors
  });
}

async function waitForRemoteBackendWakeup(signal?: AbortSignal | null): Promise<boolean> {
  const healthUrl = resolveApiUrl('/api/health');
  if (!healthUrl.startsWith('https://')) return false;

  const deadline = Date.now() + 35_000;
  while (Date.now() < deadline) {
    if (signal?.aborted) return false;
    try {
      const probe = await fetch(healthUrl, { credentials: 'include', signal });
      if (probe.ok) return true;
    } catch {
      // backend still spinning up
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  return false;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getStoredSessionToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = resolveApiUrl(path);
  const executeFetch = () =>
    fetch(url, {
      ...init,
      headers,
      credentials: 'include',
    });

  let response: Response;
  try {
    response = await executeFetch();
    if (
      (response.status === 502 || response.status === 503 || response.status === 504) &&
      (await waitForRemoteBackendWakeup(init.signal))
    ) {
      response = await executeFetch();
    }
  } catch (err) {
    if (init.signal?.aborted) throw err;
    const woke = await waitForRemoteBackendWakeup(init.signal);
    if (!woke) throw err;
    response = await executeFetch();
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && path === '/api/auth/me') {
      clearStoredSessionToken();
    }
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
