const TOKEN_KEY = 'dinovo_superadmin_token';
const BACKEND_KEY = 'dinovo_superadmin_backend_url';
const FRONTEND_KEY = 'dinovo_superadmin_frontend_url';

const runtimeHost =
  typeof window !== 'undefined' && window.location.hostname
    ? window.location.hostname
    : 'localhost';

export const DEFAULT_BACKEND_URL = (
  import.meta.env.VITE_API_BASE_URL || `http://${runtimeHost}:5000`
).replace(/\/+$/, '');

export const DEFAULT_FRONTEND_URL = (
  import.meta.env.VITE_FRONTEND_URL || `http://${runtimeHost}:5173`
).replace(/\/+$/, '');

export function getBackendUrl(): string {
  return (localStorage.getItem(BACKEND_KEY) || DEFAULT_BACKEND_URL).replace(/\/+$/, '');
}

export function getFrontendUrl(): string {
  return (localStorage.getItem(FRONTEND_KEY) || DEFAULT_FRONTEND_URL).replace(/\/+$/, '');
}

export function setTargetUrls(backendUrl: string, frontendUrl: string) {
  const b = backendUrl.trim().replace(/\/+$/, '');
  const f = frontendUrl.trim().replace(/\/+$/, '');
  if (b) localStorage.setItem(BACKEND_KEY, b);
  else localStorage.removeItem(BACKEND_KEY);
  if (f) localStorage.setItem(FRONTEND_KEY, f);
  else localStorage.removeItem(FRONTEND_KEY);
}

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class SuperAdminApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function warmUpBackend(): void {
  const base = getBackendUrl();
  fetch(`${base}/api/health`).catch(() => {
    // ignore background warm-up errors
  });
}

async function waitForRemoteBackendWakeup(base: string, signal?: AbortSignal | null): Promise<boolean> {
  if (!base.startsWith('https://')) return false;

  const deadline = Date.now() + 35_000;
  while (Date.now() < deadline) {
    if (signal?.aborted) return false;
    try {
      const probe = await fetch(`${base}/api/health`, { signal });
      if (probe.ok) return true;
    } catch {
      // backend still waking up on Render free tier
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  return false;
}

export async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = getBackendUrl();
  const token = getAdminToken();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const executeFetch = () =>
    fetch(`${base}${path}`, {
      ...options,
      headers,
    });

  let res: Response;
  try {
    res = await executeFetch();
    if (
      (res.status === 502 || res.status === 503 || res.status === 504) &&
      (await waitForRemoteBackendWakeup(base, options.signal))
    ) {
      res = await executeFetch();
    }
  } catch (err) {
    if (options.signal?.aborted) throw err;
    const woke = await waitForRemoteBackendWakeup(base, options.signal);
    if (!woke) throw err;
    res = await executeFetch();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new SuperAdminApiError(
      res.status,
      (data as { error?: string; message?: string }).error ||
        (data as { message?: string }).message ||
        `Request failed (${res.status})`
    );
  }
  return data as T;
}

export interface SuperAdminRestaurant {
  id: string;
  name: string;
  slug: string;
  status: 'DRAFT' | 'ACTIVE' | 'SUSPENDED';
  orderingMode: 'MANUAL' | 'ONLINE';
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
    mobile: string | null;
    createdAt: string;
  };
  subscription: {
    planTier: 'FREE' | 'PRO';
    subscriptionPlan: 'FREE_TRIAL' | 'BASIC' | 'PREMIUM';
    subscriptionStatus: string;
    billingCycle: 'MONTHLY' | 'ANNUAL';
    renewalDate: string | null;
    planUpdatedAt: string;
  };
  counts: {
    categories: number;
    menuItems: number;
    tables: number;
    orders: number;
    customers: number;
    reviews: number;
  };
  recentBilling: Array<{
    id: string;
    description: string;
    amountLabel: string;
    status: string;
    recordedAt: string;
  }>;
}

export interface SuperAdminProRequest {
  id: string;
  restaurantId: string;
  plan: string;
  description: string;
  amountLabel: string;
  status: string;
  recordedAt: string;
  restaurant: {
    id: string;
    name: string;
    slug: string;
    owner: { name: string; email: string };
    settings: { subscriptionPlan: string; subscriptionStatus: string } | null;
  };
}

export interface SuperAdminSupportTicket {
  id: string;
  restaurantId: string;
  subject: string;
  category: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
  restaurant: {
    id: string;
    name: string;
    slug: string;
    owner: { name: string; email: string; mobile: string | null };
  };
}

export interface SuperAdminOverviewResponse {
  systemHealth: {
    backend: {
      status: 'OPERATIONAL' | 'DEGRADED';
      uptimeSeconds: number;
      nodeVersion: string;
      memoryMb: number;
      checkedAt: string;
    };
    database: {
      status: 'OPERATIONAL' | 'DEGRADED';
      provider: string;
      latencyMs: number;
      totalOwners: number;
      totalRestaurants: number;
      totalOrders: number;
    };
  };
  summary: {
    totalRestaurants: number;
    proCount: number;
    freeCount: number;
    pendingApprovalsCount: number;
    openSupportTicketsCount: number;
  };
  restaurants: SuperAdminRestaurant[];
  proRequests: SuperAdminProRequest[];
  supportTickets: SuperAdminSupportTicket[];
}

export interface FrontendPingResult {
  url: string;
  status: 'OPERATIONAL' | 'DEGRADED' | 'OFFLINE';
  httpStatus: number | null;
  latencyMs: number;
  error?: string;
  checkedAt: string;
}

export const superAdminApi = {
  login(identifier: string, password: string) {
    return adminRequest<{
      token: string;
      owner: { id: string; name: string; email: string };
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, rememberMe: true }),
    });
  },

  getSession() {
    return adminRequest<{ owner: { id: string; name: string; email: string } }>('/api/auth/me');
  },

  getOverview() {
    return adminRequest<SuperAdminOverviewResponse>('/api/dashboard/super-admin/overview');
  },

  pingFrontend(frontendUrl: string) {
    return adminRequest<FrontendPingResult>(
      `/api/dashboard/super-admin/ping-frontend?url=${encodeURIComponent(frontendUrl)}`
    );
  },

  updateSubscription(
    restaurantId: string,
    payload: {
      action: 'GRANT_PRO' | 'REMOVE_PRO';
      billingCycle?: 'MONTHLY' | 'ANNUAL';
      durationDays?: number;
      note?: string | null;
    }
  ) {
    return adminRequest<{ message: string }>(
      `/api/dashboard/super-admin/restaurants/${restaurantId}/subscription`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  decideProRequest(id: string, action: 'APPROVE' | 'REJECT') {
    return adminRequest<{ message: string }>(
      `/api/dashboard/super-admin/pro-requests/${id}/decision`,
      {
        method: 'POST',
        body: JSON.stringify({ action }),
      }
    );
  },

  updateSupportTicketStatus(id: string, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED') {
    return adminRequest<{ message: string }>(
      `/api/dashboard/super-admin/support-tickets/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },
};
