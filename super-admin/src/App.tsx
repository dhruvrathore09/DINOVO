import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_BACKEND_URL,
  DEFAULT_FRONTEND_URL,
  getAdminToken,
  getBackendUrl,
  getFrontendUrl,
  setAdminToken,
  setTargetUrls,
  superAdminApi,
  SuperAdminApiError,
  warmUpBackend,
  type FrontendPingResult,
  type SuperAdminOverviewResponse,
  type SuperAdminRestaurant,
} from './api';

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatRemainingDays(iso?: string | null): string | null {
  if (!iso) return null;
  const diffMs = new Date(iso).getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return `Expired ${Math.abs(days)}d ago`;
  if (days === 0) return 'Expires today';
  return `${days}d left`;
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function App() {
  const [owner, setOwner] = useState<{ id: string; name: string; email: string } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Login form state
  const [email, setEmail] = useState('dhruv034@gmail.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Configurable Render/Vercel URLs
  const [backendUrlInput, setBackendUrlInput] = useState(() => getBackendUrl());
  const [frontendUrlInput, setFrontendUrlInput] = useState(() => getFrontendUrl());
  const [showTargetsDrawer, setShowTargetsDrawer] = useState(false);

  // Dashboard state
  const [overview, setOverview] = useState<SuperAdminOverviewResponse | null>(null);
  const [backendLatencyMs, setBackendLatencyMs] = useState<number | null>(null);
  const [frontendPing, setFrontendPing] = useState<FrontendPingResult | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'ALL' | 'PRO' | 'FREE'>('ALL');
  const [ticketFilter, setTicketFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'>('ALL');

  // Manage Plan Modal
  const [selectedCafe, setSelectedCafe] = useState<SuperAdminRestaurant | null>(null);
  const [grantCycle, setGrantCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [grantDays, setGrantDays] = useState('30');
  const [grantNote, setGrantNote] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    setError('');
    const t0 = performance.now();
    try {
      const [ov, fe] = await Promise.all([
        superAdminApi.getOverview(),
        superAdminApi.pingFrontend(getFrontendUrl()).catch(
          (): FrontendPingResult => ({
            url: getFrontendUrl(),
            status: 'OFFLINE',
            httpStatus: null,
            latencyMs: 0,
            error: 'Ping failed',
            checkedAt: new Date().toISOString(),
          })
        ),
      ]);
      setBackendLatencyMs(Math.max(1, Math.round(performance.now() - t0)));
      setOverview(ov);
      setFrontendPing(fe);
    } catch (err) {
      if (err instanceof SuperAdminApiError && (err.status === 401 || err.status === 403)) {
        if (err.status === 401) {
          setAdminToken(null);
          setOwner(null);
        }
        setError(err.message);
      } else {
        setError(
          err instanceof Error
            ? `Cannot reach Backend API (${getBackendUrl()}): ${err.message}`
            : 'Unable to connect to Backend API.'
        );
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    warmUpBackend();
    const token = getAdminToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    superAdminApi
      .getSession()
      .then((res) => {
        setOwner(res.owner);
        void loadOverview();
      })
      .catch(() => {
        setAdminToken(null);
        setOwner(null);
      })
      .finally(() => setAuthChecking(false));
  }, [loadOverview]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await superAdminApi.login(email.trim(), password);
      setAdminToken(res.token);
      setOwner(res.owner);
      setPassword('');
      await loadOverview();
    } catch (err) {
      setAdminToken(null);
      setLoginError(
        err instanceof SuperAdminApiError
          ? err.message
          : `Unable to reach Backend (${getBackendUrl()}). Ensure the API server is running.`
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setOwner(null);
    setOverview(null);
    setFrontendPing(null);
  };

  const handleSaveTargets = async (e: FormEvent) => {
    e.preventDefault();
    setTargetUrls(backendUrlInput, frontendUrlInput);
    setShowTargetsDrawer(false);
    setFeedback(`Connected targets updated: ${getBackendUrl()} & ${getFrontendUrl()}`);
    if (owner) {
      await loadOverview();
    }
  };

  const openGrantModal = (cafe: SuperAdminRestaurant) => {
    setSelectedCafe(cafe);
    const cycle = cafe.subscription.billingCycle || 'MONTHLY';
    setGrantCycle(cycle);
    setGrantDays(cycle === 'ANNUAL' ? '365' : '30');
    setGrantNote('');
  };

  const handleGrantPro = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCafe) return;
    setSavingAction(true);
    setError('');
    setFeedback('');
    try {
      const res = await superAdminApi.updateSubscription(selectedCafe.id, {
        action: 'GRANT_PRO',
        billingCycle: grantCycle,
        durationDays: Math.max(1, Number(grantDays) || 30),
        note: grantNote.trim() || null,
      });
      setFeedback(`${selectedCafe.name}: ${res.message}`);
      setSelectedCafe(null);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update subscription.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleRemovePro = async (cafe: SuperAdminRestaurant) => {
    setSavingAction(true);
    setError('');
    setFeedback('');
    try {
      const res = await superAdminApi.updateSubscription(cafe.id, {
        action: 'REMOVE_PRO',
      });
      setFeedback(`${cafe.name}: ${res.message}`);
      setSelectedCafe(null);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to switch plan to Free.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleDecision = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    setSavingAction(true);
    setError('');
    setFeedback('');
    try {
      const res = await superAdminApi.decideProRequest(requestId, action);
      setFeedback(res.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process approval.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleTicketStatus = async (
    ticketId: string,
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'
  ) => {
    setSavingAction(true);
    setError('');
    setFeedback('');
    try {
      const res = await superAdminApi.updateSupportTicketStatus(ticketId, status);
      setFeedback(res.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update support ticket.');
    } finally {
      setSavingAction(false);
    }
  };

  const filteredRestaurants = useMemo(() => {
    const list = overview?.restaurants ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (planFilter !== 'ALL' && r.subscription.planTier !== planFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q) ||
        r.owner.name.toLowerCase().includes(q) ||
        r.owner.email.toLowerCase().includes(q)
      );
    });
  }, [overview?.restaurants, search, planFilter]);

  const pendingRequests = useMemo(
    () => (overview?.proRequests ?? []).filter((r) => r.status === 'PENDING_VERIFICATION'),
    [overview?.proRequests]
  );

  const filteredTickets = useMemo(() => {
    const list = overview?.supportTickets ?? [];
    if (ticketFilter === 'ALL') return list;
    return list.filter((t) => t.status === ticketFilter);
  }, [overview?.supportTickets, ticketFilter]);

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#707B6D]">
        Verifying Super Admin session...
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="min-h-screen flex flex-col justify-center px-4 py-10">
        <div className="max-w-md w-full mx-auto space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider bg-[#BF897F]/20 text-[#3A3D3A]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#BF897F]" />
              Founder Control Portal
            </div>
            <h1 className="font-logo text-4xl text-[#3A3D3A]">DINOVO</h1>
            <p className="font-fraunces text-xl font-semibold text-[#3A3D3A]">
              Super Admin Login
            </p>
            <p className="text-xs text-[#707B6D]">
              Manage all listed cafés &amp; hotels, Free/Pro plans, and live infrastructure health.
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="rounded-3xl bg-[#FBF8EC] p-6 sm:p-7 space-y-4 shadow-sm"
            style={{ border: '1px solid #DAC2B2' }}
          >
            {loginError && (
              <div
                role="alert"
                className="rounded-xl px-3.5 py-2.5 text-xs font-medium"
                style={{
                  backgroundColor: 'rgba(191, 137, 127, 0.22)',
                  border: '1px solid rgba(191, 137, 127, 0.55)',
                }}
              >
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#F7F2E0]"
                style={{ border: '1px solid #DAC2B2' }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter founder password"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#F7F2E0]"
                style={{ border: '1px solid #DAC2B2' }}
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
            >
              <Lock className="h-4 w-4 text-[#BF897F]" />
              {loggingIn ? 'Signing in...' : 'Open Super Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activeBackendUrl = getBackendUrl();
  const activeFrontendUrl = getFrontendUrl();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Sticky Bar */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(247, 242, 224, 0.94)',
          borderBottom: '1px solid #DAC2B2',
        }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <span className="font-logo text-xl sm:text-3xl text-[#3A3D3A] shrink-0">DINOVO</span>
            <span className="h-4 w-px bg-[#DAC2B2] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#3A3D3A] truncate">
                Super Admin
              </p>
              <p className="text-[11px] text-[#707B6D] truncate hidden sm:block">
                {owner.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTargetsDrawer(true)}
              aria-label="Targets"
              className="inline-flex items-center gap-1.5 rounded-full p-2 sm:px-3 sm:py-2 text-xs font-semibold cursor-pointer hover:bg-[#DAC2B2]/35"
              style={{ backgroundColor: '#FBF8EC', border: '1px solid #DAC2B2' }}
            >
              <Link2 className="h-3.5 w-3.5 text-[#BF897F]" />
              <span className="hidden sm:inline">Targets</span>
            </button>

            <button
              type="button"
              disabled={loadingData}
              onClick={() => void loadOverview()}
              aria-label="Refresh"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 sm:px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 rounded-full p-2 sm:px-3 sm:py-2 text-xs font-semibold cursor-pointer hover:bg-[#DAC2B2]/35"
              style={{ backgroundColor: '#FBF8EC', border: '1px solid #DAC2B2' }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 sm:space-y-6 overflow-x-hidden">
        {feedback && (
          <div
            className="rounded-2xl px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-2 min-w-0"
            style={{
              backgroundColor: 'rgba(112, 123, 109, 0.16)',
              border: '1px solid #707B6D',
            }}
          >
            <span className="min-w-0 break-words">{feedback}</span>
            <button type="button" onClick={() => setFeedback('')} className="cursor-pointer p-1 shrink-0">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-medium break-words"
            style={{
              backgroundColor: 'rgba(191, 137, 127, 0.22)',
              border: '1px solid rgba(191, 137, 127, 0.55)',
            }}
          >
            {error}
          </div>
        )}

        {/* 1. LIVE INFRASTRUCTURE MONITOR: BACKEND, FRONTEND, DATABASE */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="font-fraunces text-lg sm:text-xl font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#BF897F] shrink-0" />
              <span>Live Stack Health</span>
            </h2>
            <span className="text-[11px] text-[#707B6D]">
              {overview?.systemHealth.backend.checkedAt
                ? `Last checked ${new Date(overview.systemHealth.backend.checkedAt).toLocaleTimeString()}`
                : 'Checking...'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            {/* Backend API Health */}
            <div
              className="rounded-2xl bg-[#FBF8EC] p-4 sm:p-5 space-y-3 min-w-0 overflow-hidden"
              style={{ border: '1px solid #DAC2B2' }}
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="h-9 w-9 rounded-xl bg-[#3A3D3A] text-[#F7F2E0] flex items-center justify-center shrink-0">
                    <Server className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">Backend API</p>
                    <p
                      title={activeBackendUrl}
                      className="text-[11px] text-[#707B6D] font-mono truncate"
                    >
                      {activeBackendUrl}
                    </p>
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor:
                      overview?.systemHealth.backend.status === 'OPERATIONAL'
                        ? 'rgba(112, 123, 109, 0.18)'
                        : 'rgba(191, 137, 127, 0.25)',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        overview?.systemHealth.backend.status === 'OPERATIONAL'
                          ? '#707B6D'
                          : '#BF897F',
                    }}
                  />
                  {overview?.systemHealth.backend.status === 'OPERATIONAL' ? 'Active' : 'Offline'}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-2 pt-3 text-xs"
                style={{ borderTop: '1px solid rgba(218, 194, 178, 0.65)' }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">API RTT</p>
                  <p className="font-bold truncate">{backendLatencyMs ? `${backendLatencyMs} ms` : '—'}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">Uptime</p>
                  <p className="font-bold truncate">
                    {overview ? formatUptime(overview.systemHealth.backend.uptimeSeconds) : '—'}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">Memory</p>
                  <p className="font-bold truncate">
                    {overview ? `${overview.systemHealth.backend.memoryMb} MB` : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Frontend Web Health */}
            <div
              className="rounded-2xl bg-[#FBF8EC] p-4 sm:p-5 space-y-3 min-w-0 overflow-hidden"
              style={{ border: '1px solid #DAC2B2' }}
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="h-9 w-9 rounded-xl bg-[#BF897F]/25 text-[#3A3D3A] flex items-center justify-center shrink-0">
                    <Globe className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">Frontend App</p>
                    <p
                      title={activeFrontendUrl}
                      className="text-[11px] text-[#707B6D] font-mono truncate"
                    >
                      {activeFrontendUrl}
                    </p>
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor:
                      frontendPing?.status === 'OPERATIONAL'
                        ? 'rgba(112, 123, 109, 0.18)'
                        : 'rgba(191, 137, 127, 0.25)',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        frontendPing?.status === 'OPERATIONAL' ? '#707B6D' : '#BF897F',
                    }}
                  />
                  {frontendPing?.status === 'OPERATIONAL'
                    ? 'Active'
                    : frontendPing?.status === 'DEGRADED'
                    ? 'Degraded'
                    : 'Offline'}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-2 pt-3 text-xs"
                style={{ borderTop: '1px solid rgba(218, 194, 178, 0.65)' }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">Ping</p>
                  <p className="font-bold truncate">
                    {frontendPing && frontendPing.latencyMs > 0
                      ? `${frontendPing.latencyMs} ms`
                      : '—'}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">HTTP</p>
                  <p className="font-bold truncate">{frontendPing?.httpStatus ?? '—'}</p>
                </div>
                <div className="flex items-end justify-end">
                  <a
                    href={activeFrontendUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold underline text-[#3A3D3A] whitespace-nowrap"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* PostgreSQL DB Health */}
            <div
              className="rounded-2xl bg-[#FBF8EC] p-4 sm:p-5 space-y-3 min-w-0 overflow-hidden"
              style={{ border: '1px solid #DAC2B2' }}
            >
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="h-9 w-9 rounded-xl bg-[#707B6D]/20 text-[#3A3D3A] flex items-center justify-center shrink-0">
                    <Database className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">Database</p>
                    <p className="text-[11px] text-[#707B6D] truncate">
                      {overview?.systemHealth.database.provider || 'PostgreSQL · Prisma'}
                    </p>
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor:
                      overview?.systemHealth.database.status === 'OPERATIONAL'
                        ? 'rgba(112, 123, 109, 0.18)'
                        : 'rgba(191, 137, 127, 0.25)',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        overview?.systemHealth.database.status === 'OPERATIONAL'
                          ? '#707B6D'
                          : '#BF897F',
                    }}
                  />
                  {overview?.systemHealth.database.status === 'OPERATIONAL' ? 'Active' : 'Issue'}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-2 pt-3 text-xs"
                style={{ borderTop: '1px solid rgba(218, 194, 178, 0.65)' }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">Query Ping</p>
                  <p className="font-bold truncate">
                    {overview ? `${overview.systemHealth.database.latencyMs} ms` : '—'}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">Owners</p>
                  <p className="font-bold truncate">{overview?.systemHealth.database.totalOwners ?? '—'}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-[#707B6D]">Orders</p>
                  <p className="font-bold truncate">{overview?.systemHealth.database.totalOrders ?? '—'}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. SUMMARY COUNTS */}
        {overview && (
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {[
              { label: 'Total Hotels & Cafés', value: overview.summary.totalRestaurants },
              { label: 'Active Pro Plans', value: overview.summary.proCount, accent: '#BF897F' },
              { label: 'Free Plans', value: overview.summary.freeCount },
              {
                label: 'Pending PhonePe UTRs',
                value: overview.summary.pendingApprovalsCount,
                accent: overview.summary.pendingApprovalsCount > 0 ? '#BF897F' : undefined,
              },
              {
                label: 'Open Support Issues',
                value: overview.summary.openSupportTicketsCount,
                accent: overview.summary.openSupportTicketsCount > 0 ? '#BF897F' : undefined,
                spanFullMobile: true,
              },
            ].map((card) => (
              <div
                key={card.label}
                className={`rounded-2xl bg-[#FBF8EC] p-3.5 sm:p-5 min-w-0 ${
                  card.spanFullMobile ? 'col-span-2 sm:col-span-1' : ''
                }`}
                style={{ border: '1px solid #DAC2B2' }}
              >
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#707B6D] leading-snug">
                  {card.label}
                </p>
                <p
                  className="font-fraunces text-2xl sm:text-3xl font-bold mt-1.5"
                  style={{ color: card.accent || '#3A3D3A' }}
                >
                  {card.value}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* 3. PRO PAYMENT APPROVALS & RECENT UTR LOG */}
        {overview && (
          <section
            className="rounded-2xl bg-[#FBF8EC] p-4 sm:p-5 space-y-4 min-w-0 overflow-hidden"
            style={{
              border: pendingRequests.length > 0 ? '1.5px solid #BF897F' : '1px solid #DAC2B2',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-fraunces text-base sm:text-lg font-semibold">
                  Pro Payment Approvals ({pendingRequests.length} pending)
                </h2>
                <p className="text-xs text-[#707B6D]">
                  Verify incoming PhonePe UTR payments and inspect recent Pro billing activity.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingData}
                onClick={() => void loadOverview()}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 shrink-0"
                style={{ border: '1px solid #DAC2B2', backgroundColor: '#F7F2E0' }}
              >
                Refresh Requests
              </button>
            </div>

            {overview.proRequests.length === 0 ? (
              <p className="text-xs text-[#707B6D]">No Pro payment requests submitted yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto no-scrollbar pr-0.5">
                {overview.proRequests.map((reqItem) => {
                  const isPending = reqItem.status === 'PENDING_VERIFICATION';
                  return (
                    <div
                      key={reqItem.id}
                      className="rounded-xl p-3.5 bg-[#F7F2E0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs min-w-0"
                      style={{
                        border: isPending ? '1.5px solid #BF897F' : '1px solid #DAC2B2',
                      }}
                    >
                      <div className="space-y-1 min-w-0 flex-1 break-words">
                        <p className="font-bold text-sm text-[#3A3D3A] break-words">
                          {reqItem.restaurant.name}{' '}
                          <span className="font-normal text-xs text-[#707B6D] break-all">
                            ({reqItem.restaurant.owner.email})
                          </span>{' '}
                          · <span className="text-xs font-semibold">{reqItem.amountLabel}</span>
                        </p>
                        <p className="text-[#3A3D3A] break-words">{reqItem.description}</p>
                        <p className="text-[11px] text-[#707B6D]">
                          Submitted {new Date(reqItem.recordedAt).toLocaleString()} · Status:{' '}
                          <strong className="text-[#3A3D3A]">{reqItem.status}</strong>
                        </p>
                      </div>

                      {isPending && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleDecision(reqItem.id, 'APPROVE')}
                            className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#BF897F]" />
                            Accept Pro
                          </button>
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleDecision(reqItem.id, 'REJECT')}
                            className="rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            style={{
                              border: '1px solid #BF897F',
                              backgroundColor: '#FBF8EC',
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 3B. REPORTED ISSUES & SUPPORT TICKETS */}
        {overview && (
          <section
            className="rounded-2xl bg-[#FBF8EC] p-4 sm:p-5 space-y-4 min-w-0 overflow-hidden"
            style={{
              border:
                overview.summary.openSupportTicketsCount > 0
                  ? '1.5px solid #BF897F'
                  : '1px solid #DAC2B2',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-fraunces text-base sm:text-lg font-semibold flex items-center gap-2 flex-wrap">
                  <Ticket className="h-4 w-4 text-[#BF897F] shrink-0" />
                  <span>
                    Reported Issues &amp; Support Tickets (
                    {overview.summary.openSupportTicketsCount} open)
                  </span>
                </h2>
                <p className="text-xs text-[#707B6D]">
                  Support requests submitted from hotel/café dashboards.
                </p>
              </div>

              <div
                className="flex flex-wrap items-center gap-1 rounded-2xl sm:rounded-full p-1 bg-[#F7F2E0] self-start max-w-full"
                style={{ border: '1px solid #DAC2B2' }}
              >
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'OPEN', label: 'Open' },
                    { id: 'IN_PROGRESS', label: 'In Progress' },
                    { id: 'RESOLVED', label: 'Resolved' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTicketFilter(tab.id)}
                    className="rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: ticketFilter === tab.id ? '#3A3D3A' : 'transparent',
                      color: ticketFilter === tab.id ? '#F7F2E0' : '#707B6D',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredTickets.length === 0 ? (
              <p className="text-xs text-[#707B6D]">No support tickets match this filter.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto no-scrollbar pr-0.5">
                {filteredTickets.map((ticket) => {
                  const isOpen = ticket.status !== 'RESOLVED';
                  return (
                    <div
                      key={ticket.id}
                      className="rounded-xl p-3.5 sm:p-4 bg-[#F7F2E0] flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs min-w-0"
                      style={{
                        border: isOpen ? '1.5px solid #BF897F' : '1px solid #DAC2B2',
                      }}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1 break-words">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-[#3A3D3A] break-words">
                            {ticket.subject}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0"
                            style={{
                              backgroundColor: 'rgba(112, 123, 109, 0.16)',
                              color: '#3A3D3A',
                            }}
                          >
                            {ticket.category.replace('_', ' ')}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0"
                            style={{
                              backgroundColor:
                                ticket.status === 'RESOLVED'
                                  ? 'rgba(112, 123, 109, 0.16)'
                                  : '#BF897F',
                              color: ticket.status === 'RESOLVED' ? '#3A3D3A' : '#F7F2E0',
                            }}
                          >
                            {ticket.status.replace('_', ' ')}
                          </span>
                        </div>

                        <p className="text-[#3A3D3A] leading-relaxed break-words">{ticket.message}</p>

                        <p className="text-[11px] text-[#707B6D] break-words">
                          <strong className="text-[#3A3D3A]">{ticket.restaurant.name}</strong> ·{' '}
                          {ticket.restaurant.owner.name} (
                          <span className="break-all">{ticket.restaurant.owner.email}</span>
                          {ticket.restaurant.owner.mobile
                            ? ` · ${ticket.restaurant.owner.mobile}`
                            : ''}
                          ) · {new Date(ticket.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {ticket.status !== 'IN_PROGRESS' && ticket.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleTicketStatus(ticket.id, 'IN_PROGRESS')}
                            className="rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            style={{ border: '1px solid #DAC2B2', backgroundColor: '#FBF8EC' }}
                          >
                            Mark In Progress
                          </button>
                        )}
                        {ticket.status !== 'RESOLVED' ? (
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleTicketStatus(ticket.id, 'RESOLVED')}
                            className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#BF897F]" />
                            Mark Resolved
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleTicketStatus(ticket.id, 'OPEN')}
                            className="rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            style={{ border: '1px solid #DAC2B2', backgroundColor: '#FBF8EC' }}
                          >
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* 4. ALL LISTED HOTELS & CAFES DIRECTORY */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-fraunces text-xl font-semibold flex items-center gap-2">
                <Store className="h-5 w-5 text-[#BF897F]" />
                All Listed Hotels &amp; Cafés ({filteredRestaurants.length})
              </h2>
              <p className="text-xs text-[#707B6D]">
                Inspect Free vs Pro plans with dates, and add, extend, or remove subscriptions.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64 min-w-0">
                <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#707B6D]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search café, owner, email..."
                  className="w-full rounded-full pl-9 pr-3 py-2 text-xs bg-[#FBF8EC]"
                  style={{ border: '1px solid #DAC2B2' }}
                />
              </div>

              <div
                className="inline-flex flex-wrap rounded-full p-1 bg-[#FBF8EC] max-w-full"
                style={{ border: '1px solid #DAC2B2' }}
              >
                {(['ALL', 'PRO', 'FREE'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPlanFilter(tab)}
                    className="rounded-full px-3 py-1 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: planFilter === tab ? '#3A3D3A' : 'transparent',
                      color: planFilter === tab ? '#F7F2E0' : '#707B6D',
                    }}
                  >
                    {tab === 'ALL' ? 'All' : tab === 'PRO' ? 'Pro' : 'Free'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredRestaurants.length === 0 ? (
            <div
              className="rounded-2xl bg-[#FBF8EC] p-8 text-center text-xs text-[#707B6D]"
              style={{ border: '1px solid #DAC2B2' }}
            >
              No hotels or cafés match your filter.
            </div>
          ) : (
            <>
              {/* Mobile & Tablet Cards (< lg) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-4">
                {filteredRestaurants.map((cafe) => {
                  const isPro = cafe.subscription.planTier === 'PRO';
                  const remaining = formatRemainingDays(cafe.subscription.renewalDate);
                  return (
                    <article
                      key={cafe.id}
                      className="rounded-2xl bg-[#FBF8EC] p-4 space-y-3 min-w-0 overflow-hidden"
                      style={{
                        border: isPro ? '1.5px solid #BF897F' : '1px solid #DAC2B2',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-fraunces text-lg font-semibold text-[#3A3D3A] truncate">
                            {cafe.name}
                          </h3>
                          <a
                            href={`${activeFrontendUrl}/menu/${cafe.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#707B6D] underline max-w-full"
                          >
                            <span className="truncate">/menu/{cafe.slug}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                        <span
                          className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: isPro ? '#BF897F' : 'rgba(112, 123, 109, 0.16)',
                            color: isPro ? '#F7F2E0' : '#3A3D3A',
                          }}
                        >
                          {isPro ? `PRO · ${cafe.subscription.billingCycle}` : 'FREE'}
                        </span>
                      </div>

                      <div className="text-xs space-y-1 text-[#707B6D] break-words">
                        <p className="break-words">
                          Owner: <strong className="text-[#3A3D3A]">{cafe.owner.name}</strong> ·{' '}
                          <span className="break-all">{cafe.owner.email}</span>
                        </p>
                        <p className="break-words">
                          Activity: {cafe.counts.menuItems} dishes · {cafe.counts.tables} tables ·{' '}
                          {cafe.counts.orders} orders · {cafe.orderingMode}
                        </p>
                      </div>

                      <div
                        className="rounded-xl p-3 bg-[#F7F2E0] grid grid-cols-2 gap-2 text-[11px]"
                        style={{ border: '1px solid rgba(218, 194, 178, 0.7)' }}
                      >
                        <div>
                          <span className="text-[#707B6D] block">Listed Date</span>
                          <strong className="text-[#3A3D3A]">{formatDate(cafe.createdAt)}</strong>
                        </div>
                        <div>
                          <span className="text-[#707B6D] block">
                            {isPro ? 'Pro Valid Until' : 'Plan Status'}
                          </span>
                          <strong className="text-[#3A3D3A]">
                            {isPro
                              ? `${formatDate(cafe.subscription.renewalDate)}${
                                  remaining ? ` (${remaining})` : ''
                                }`
                              : `Free (${cafe.subscription.subscriptionStatus})`}
                          </strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openGrantModal(cafe)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#BF897F]" />
                          {isPro ? 'Extend / Edit Pro' : 'Add Pro Plan'}
                        </button>
                        {isPro && (
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => void handleRemovePro(cafe)}
                            className="inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            style={{
                              border: '1px solid #BF897F',
                              backgroundColor: '#F7F2E0',
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#BF897F]" />
                            Remove Pro
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop / Laptop Table (lg+) */}
              <div
                className="hidden lg:block rounded-2xl bg-[#FBF8EC] overflow-hidden"
                style={{ border: '1px solid #DAC2B2' }}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className="text-[11px] uppercase tracking-wider text-[#707B6D]"
                      style={{
                        backgroundColor: '#F7F2E0',
                        borderBottom: '1px solid #DAC2B2',
                      }}
                    >
                      <th className="py-3.5 px-4 font-bold">Hotel / Café</th>
                      <th className="py-3.5 px-4 font-bold">Owner Contact</th>
                      <th className="py-3.5 px-4 font-bold">Usage</th>
                      <th className="py-3.5 px-4 font-bold">Subscription Plan</th>
                      <th className="py-3.5 px-4 font-bold">Dates (Joined &amp; Valid Until)</th>
                      <th className="py-3.5 px-4 font-bold text-right">Plan Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'rgba(218, 194, 178, 0.65)' }}>
                    {filteredRestaurants.map((cafe) => {
                      const isPro = cafe.subscription.planTier === 'PRO';
                      const remaining = formatRemainingDays(cafe.subscription.renewalDate);
                      return (
                        <tr key={cafe.id} className="hover:bg-[#F7F2E0]/55">
                          <td className="py-3.5 px-4 align-top">
                            <p className="font-fraunces text-sm font-semibold text-[#3A3D3A]">
                              {cafe.name}
                            </p>
                            <a
                              href={`${activeFrontendUrl}/menu/${cafe.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[#707B6D] underline mt-0.5"
                            >
                              /menu/{cafe.slug}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <p className="text-[11px] text-[#707B6D] mt-0.5">
                              {cafe.status} · {cafe.orderingMode}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            <p className="font-semibold text-[#3A3D3A]">{cafe.owner.name}</p>
                            <p className="text-[#707B6D]">{cafe.owner.email}</p>
                            {cafe.owner.mobile && (
                              <p className="text-[11px] text-[#707B6D]">{cafe.owner.mobile}</p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top text-[#707B6D]">
                            <p>{cafe.counts.menuItems} dishes</p>
                            <p>{cafe.counts.tables} tables</p>
                            <p>{cafe.counts.orders} orders</p>
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                              style={{
                                backgroundColor: isPro
                                  ? '#BF897F'
                                  : 'rgba(112, 123, 109, 0.16)',
                                color: isPro ? '#F7F2E0' : '#3A3D3A',
                              }}
                            >
                              {isPro ? 'Pro' : 'Free'}
                            </span>
                            <p className="text-[11px] text-[#707B6D] mt-1">
                              {isPro
                                ? `${cafe.subscription.billingCycle} · ${cafe.subscription.subscriptionStatus}`
                                : cafe.subscription.subscriptionStatus}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top space-y-1">
                            <p className="text-[#707B6D]">
                              Listed:{' '}
                              <strong className="text-[#3A3D3A]">
                                {formatDate(cafe.createdAt)}
                              </strong>
                            </p>
                            <p className="text-[#707B6D]">
                              {isPro ? 'Valid Until: ' : 'Updated: '}
                              <strong className="text-[#3A3D3A]">
                                {isPro
                                  ? formatDate(cafe.subscription.renewalDate)
                                  : formatDate(cafe.subscription.planUpdatedAt)}
                              </strong>
                              {isPro && remaining && (
                                <span className="ml-1.5 text-[11px] font-semibold text-[#BF897F]">
                                  ({remaining})
                                </span>
                              )}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 align-top text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openGrantModal(cafe)}
                                className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                              >
                                <Plus className="h-3.5 w-3.5 text-[#BF897F]" />
                                {isPro ? 'Extend Pro' : 'Add Pro'}
                              </button>
                              {isPro && (
                                <button
                                  type="button"
                                  disabled={savingAction}
                                  onClick={() => void handleRemovePro(cafe)}
                                  className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  style={{
                                    border: '1px solid #BF897F',
                                    backgroundColor: '#F7F2E0',
                                  }}
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </main>

      {/* Grant / Extend Pro Modal */}
      {selectedCafe && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.52)', backdropFilter: 'blur(4px)' }}
        >
          <form
            onSubmit={handleGrantPro}
            className="w-full max-w-md rounded-3xl bg-[#FBF8EC] p-5 sm:p-6 space-y-4 shadow-2xl"
            style={{ border: '1.5px solid #BF897F' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#BF897F]">
                  Manage Subscription Plan
                </p>
                <h3 className="font-fraunces text-xl font-semibold text-[#3A3D3A] mt-0.5">
                  {selectedCafe.name}
                </h3>
                <p className="text-xs text-[#707B6D]">{selectedCafe.owner.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCafe(null)}
                className="p-1.5 rounded-full hover:bg-[#DAC2B2]/35 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { cycle: 'MONTHLY', label: 'Pro Monthly', sub: '₹499 · 30 days', days: '30' },
                  { cycle: 'ANNUAL', label: 'Pro Annual', sub: '₹4,790 · 365 days', days: '365' },
                ] as const
              ).map((opt) => {
                const active = grantCycle === opt.cycle;
                return (
                  <button
                    key={opt.cycle}
                    type="button"
                    onClick={() => {
                      setGrantCycle(opt.cycle);
                      setGrantDays(opt.days);
                    }}
                    className="rounded-2xl p-3 text-left cursor-pointer"
                    style={{
                      backgroundColor: active ? '#3A3D3A' : '#F7F2E0',
                      color: active ? '#F7F2E0' : '#3A3D3A',
                      border: active ? '1.5px solid #3A3D3A' : '1px solid #DAC2B2',
                    }}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="text-[11px] mt-0.5 opacity-80">{opt.sub}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#707B6D]" />
                  Duration (Days from today)
                </span>
              </label>
              <input
                type="number"
                min={1}
                max={3650}
                required
                value={grantDays}
                onChange={(e) => setGrantDays(e.target.value)}
                className="w-full rounded-xl px-3.5 py-2 text-sm bg-[#F7F2E0]"
                style={{ border: '1px solid #DAC2B2' }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Admin Note (Optional)</label>
              <input
                type="text"
                value={grantNote}
                onChange={(e) => setGrantNote(e.target.value)}
                placeholder="e.g. Verified PhonePe UTR / Partner trial"
                className="w-full rounded-xl px-3.5 py-2 text-sm bg-[#F7F2E0]"
                style={{ border: '1px solid #DAC2B2' }}
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                disabled={savingAction}
                className="flex-1 rounded-full px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                {savingAction ? 'Saving...' : 'Activate / Update Pro'}
              </button>
              {selectedCafe.subscription.planTier === 'PRO' && (
                <button
                  type="button"
                  disabled={savingAction}
                  onClick={() => void handleRemovePro(selectedCafe)}
                  className="rounded-full px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  style={{ border: '1px solid #BF897F', backgroundColor: '#F7F2E0' }}
                >
                  Remove Pro → Free
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Configurable Environment Targets Modal */}
      {showTargetsDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.52)', backdropFilter: 'blur(4px)' }}
        >
          <form
            onSubmit={handleSaveTargets}
            className="w-full max-w-md rounded-3xl bg-[#FBF8EC] p-5 sm:p-6 space-y-4 shadow-2xl"
            style={{ border: '1px solid #DAC2B2' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-fraunces text-xl font-semibold">Environment Targets</h3>
              <button
                type="button"
                onClick={() => setShowTargetsDrawer(false)}
                className="p-1.5 rounded-full hover:bg-[#DAC2B2]/35 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#707B6D]">
              Switch between your local dev servers and your deployed Render / Vercel URLs anytime.
            </p>
            <div>
              <label className="block text-xs font-semibold mb-1">Backend API URL (Render / Local)</label>
              <input
                type="url"
                required
                value={backendUrlInput}
                onChange={(e) => setBackendUrlInput(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-xs bg-[#F7F2E0] font-mono"
                style={{ border: '1px solid #DAC2B2' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Frontend App URL (Vercel / Local)</label>
              <input
                type="url"
                required
                value={frontendUrlInput}
                onChange={(e) => setFrontendUrlInput(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-xs bg-[#F7F2E0] font-mono"
                style={{ border: '1px solid #DAC2B2' }}
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setBackendUrlInput(DEFAULT_BACKEND_URL);
                  setFrontendUrlInput(DEFAULT_FRONTEND_URL);
                }}
                className="text-xs underline text-[#707B6D] cursor-pointer"
              >
                Reset to Defaults
              </button>
              <button
                type="submit"
                className="rounded-full px-5 py-2 text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                Save &amp; Reconnect
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
