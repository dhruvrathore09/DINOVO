import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  QrCode,
  Settings,
  Sparkles,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { DinovoLogo } from '../components/DinovoLogo';
import { useAuth } from '../context/AuthContext';
import { isProRestaurant } from '../lib/plan';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dashboard/menu', label: 'Menu & Categories', icon: BookOpen },
  { to: '/dashboard/tables', label: 'Table Management', icon: QrCode },
  { to: '/dashboard/customers', label: 'Customer Management', icon: Users },
  { to: '/dashboard/reviews', label: 'Reviews & Feedback', icon: MessageSquare },
  { to: '/dashboard/analytics', label: 'AI Analytics', icon: BarChart3, proBadge: true },
  { to: '/dashboard/staff', label: 'Staff Management', icon: UserCog },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout() {
  const { owner, restaurant, logout } = useAuth();
  const isPro = isProRestaurant(restaurant);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--dinovo-surface)' }}>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.45)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{
          backgroundColor: '#3A3D3A',
          color: '#F7F2E0',
        }}
      >
        <div
          className="h-16 px-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid rgba(218, 194, 178, 0.22)' }}
        >
          <Link to="/dashboard">
            <DinovoLogo variant="light" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#F7F2E0]/75 hover:text-[#F7F2E0] cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Dashboard navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#BF897F' : 'transparent',
                  color: isActive ? '#F7F2E0' : 'rgba(247, 242, 224, 0.82)',
                  fontWeight: isActive ? 700 : 500,
                })}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.proBadge && !isPro && (
                  <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#BF897F]/25 text-[#DAC2B2]">
                    Pro
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div
          className="p-4 space-y-3"
          style={{ borderTop: '1px solid rgba(218, 194, 178, 0.22)' }}
        >
          {!isPro && (
            <Link
              to="/dashboard/upgrade"
              onClick={() => setSidebarOpen(false)}
              className="w-full flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: '#BF897F',
                color: '#F7F2E0',
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Upgrade to Pro
            </Link>
          )}
          <div
            className="rounded-xl p-3"
            style={{ backgroundColor: 'rgba(247, 242, 224, 0.08)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px]" style={{ color: '#DAC2B2' }}>
                Signed in owner
              </p>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: isPro ? 'rgba(191, 137, 127, 0.28)' : 'rgba(247, 242, 224, 0.14)',
                  color: '#F7F2E0',
                }}
              >
                {isPro ? 'PRO' : 'FREE'}
              </span>
            </div>
            <p className="text-sm font-semibold truncate mt-0.5 text-[#F7F2E0]">{owner?.name}</p>
            <p className="text-xs truncate opacity-75 text-[#F7F2E0]">{owner?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[#F7F2E0]/10"
            style={{
              border: '1px solid rgba(218, 194, 178, 0.35)',
              color: '#F7F2E0',
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="h-16 bg-[#FBF8EC] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20"
          style={{ borderBottom: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg cursor-pointer"
              style={{ color: 'var(--dinovo-navy)' }}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
              <span className="font-bold truncate" style={{ color: 'var(--dinovo-navy)' }}>
                {restaurant?.name}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'rgba(191, 137, 127, 0.22)',
                  color: '#3A3D3A',
                }}
              >
                {restaurant?.orderingMode === 'MANUAL'
                  ? 'Mode: Manual Ordering'
                  : 'Mode: Online Ordering'}
              </span>
              <Link
                to={isPro ? '/dashboard/upgrade' : '/dashboard/upgrade'}
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: isPro ? '#3A3D3A' : 'rgba(112, 123, 109, 0.18)',
                  color: isPro ? '#F7F2E0' : '#3A3D3A',
                }}
              >
                {isPro ? 'Pro Active' : 'Free Plan · Upgrade'}
              </Link>
            </div>
          </div>

          <Link
            to="/"
            className="text-xs font-medium hover:underline shrink-0"
            style={{ color: 'var(--dinovo-slate-blue)' }}
          >
            Landing Page
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
