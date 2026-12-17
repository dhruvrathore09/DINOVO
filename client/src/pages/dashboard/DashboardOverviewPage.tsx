import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CalendarDays, Check, Info, RefreshCw, Settings } from 'lucide-react';
import {
  orderService,
  type DashboardOrderRecord,
  type OrderStatusType,
  type WaiterCallRecord,
} from '../../services/orderService';
import { restaurantService } from '../../services/restaurantService';
import type { DashboardOverview } from '../../types/dashboard';

const ORDER_STATUSES: OrderStatusType[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELLED',
];

const INITIAL_VISIBLE_ORDERS = 3;
const ORDERS_PAGE_STEP = 5;

function getLocalStartOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function DashboardOverviewPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [waiterCalls, setWaiterCalls] = useState<WaiterCallRecord[]>([]);
  const [orders, setOrders] = useState<DashboardOrderRecord[]>([]);
  const [visibleOrdersCount, setVisibleOrdersCount] = useState(INITIAL_VISIBLE_ORDERS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAll = async (silent = false) => {
    if (silent) setRefreshing(true);
    try {
      const startOfToday = getLocalStartOfToday();
      const [ov, callsRes, ordersRes] = await Promise.all([
        restaurantService.getOverview(),
        orderService.listWaiterCalls(),
        orderService.listOrders(startOfToday.toISOString()),
      ]);
      const todayOrders = ordersRes.orders.filter(
        (o) => new Date(o.createdAt).getTime() >= startOfToday.getTime()
      );
      setOverview(ov);
      setWaiterCalls(callsRes.waiterCalls);
      setOrders(todayOrders);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadAll(false);
  }, []);

  const handleWaiterAction = async (id: string, status: 'ACKNOWLEDGED' | 'RESOLVED') => {
    await orderService.updateWaiterCallStatus(id, status);
    await loadAll(true);
  };

  const handleOrderStatusChange = async (id: string, status: OrderStatusType) => {
    await orderService.updateOrderStatus(id, status);
    await loadAll(true);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-20 rounded-xl bg-[#DAC2B2]/45 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-[#DAC2B2]/45 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div
        className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
        style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-navy)' }}
      >
        {error || 'Dashboard overview unavailable.'}
      </div>
    );
  }

  const { restaurant, metrics, recentActivity, popularItems, dailyTrends = [] } = overview;
  const maxTrendOrders = Math.max(1, ...dailyTrends.map((d) => d.orders));
  const activeWaiterCalls = waiterCalls.filter((c) => c.status !== 'RESOLVED');

  const today = new Date();
  const todayWeekday = today.toLocaleDateString('en-US', { weekday: 'long' });
  const todayDayMonth = today.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  const todayMonthYear = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const cards = [
    { label: 'Active Tables', metric: metrics.activeTables },
    { label: "Today's Revenue", metric: metrics.todayRevenue },
    { label: "Today's Orders", metric: metrics.todayOrders },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            {restaurant.name}
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Slug: <span className="font-mono">{restaurant.slug}</span> · Status:{' '}
            <strong>{restaurant.status}</strong> · Ordering Mode:{' '}
            <strong>{restaurant.orderingMode}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadAll(true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold bg-[#FBF8EC] cursor-pointer"
            style={{ border: '1px solid var(--dinovo-border-strong)', color: 'var(--dinovo-navy)' }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/dashboard/settings"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--dinovo-navy)',
              color: '#F7F2E0',
            }}
          >
            <Settings className="h-3.5 w-3.5" />
            Restaurant Settings
          </Link>
        </div>
      </div>

      {restaurant.orderingMode === 'MANUAL' && (
        <div
          className="rounded-xl p-4 flex items-start gap-3 text-sm"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            border: '1px solid rgba(191, 137, 127, 0.55)',
            color: 'var(--dinovo-navy)',
          }}
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Manual Waiter Ordering Mode Active</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
              Dinovo does not fabricate order counts or revenue when digital orders are not
              recorded.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards (4 boxes: Today's Date, Active Tables, Today's Revenue, Today's Orders) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className="dinovo-card-hover relative overflow-hidden rounded-xl p-5 flex flex-col justify-between"
          style={{
            background:
              'linear-gradient(135deg, #FBF8EC 0%, rgba(218, 194, 178, 0.34) 100%)',
            border: '1px solid var(--dinovo-border-strong)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--dinovo-slate-blue)' }}
            >
              Today&apos;s Date
            </span>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'rgba(191, 137, 127, 0.22)',
                color: 'var(--dinovo-navy)',
              }}
            >
              <CalendarDays className="h-3 w-3" style={{ color: '#BF897F' }} />
              {todayWeekday}
            </span>
          </div>
          <div className="mt-3">
            <p
              className="font-display text-2xl font-bold leading-tight"
              style={{ color: 'var(--dinovo-navy)' }}
            >
              {todayDayMonth}
            </p>
            <p className="mt-1 text-xs font-medium" style={{ color: '#707B6D' }}>
              {todayMonthYear}
            </p>
          </div>
        </div>

        {cards.map((card) => (
          <div
            key={card.label}
            className="dinovo-card-hover rounded-xl bg-[#FBF8EC] p-5 flex flex-col justify-between"
            style={{ border: '1px solid var(--dinovo-border)' }}
          >
            <p
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--dinovo-slate-blue)' }}
            >
              {card.label}
            </p>
            <div className="mt-3">
              <p
                className={`font-bold ${card.metric.available ? 'text-2xl' : 'text-base'}`}
                style={{ color: 'var(--dinovo-navy)' }}
              >
                {card.metric.available ? card.metric.value : card.metric.displayText}
              </p>
              {card.metric.reason && (
                <p className="mt-1 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  {card.metric.reason}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Live Waiter Calls (Mode A) */}
      {(restaurant.orderingMode === 'MANUAL' || activeWaiterCalls.length > 0) && (
        <div
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-3"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--dinovo-navy)' }}>
              <BellRing className="h-4 w-4" />
              Waiter Requests ({activeWaiterCalls.length} active)
            </h2>
          </div>

          {activeWaiterCalls.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              No active waiter requests. When a guest taps Call Waiter from the digital menu, it
              appears here.
            </p>
          ) : (
            <div className="space-y-2">
              {activeWaiterCalls.map((call) => (
                <div
                  key={call.id}
                  className="rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--dinovo-surface)', border: '1px solid var(--dinovo-border)' }}
                >
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      {call.tableNameSnapshot || 'General Menu Guest'} ·{' '}
                      <span className="text-xs font-medium">{call.status}</span>
                    </p>
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Requested at {new Date(call.createdAt).toLocaleTimeString()}
                      {call.note ? ` · "${call.note}"` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {call.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => void handleWaiterAction(call.id, 'ACKNOWLEDGED')}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{ border: '1px solid var(--dinovo-border-strong)' }}
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleWaiterAction(call.id, 'RESOLVED')}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                    >
                      <Check className="h-3 w-3" />
                      Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Online Orders Queue (Mode B — Today Only, Resets Daily) */}
      {(restaurant.orderingMode === 'ONLINE' || orders.length > 0) && (
        <div
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-3"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              Today&apos;s Digital Orders ({orders.length})
            </h2>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'rgba(112, 123, 109, 0.14)',
                color: '#707B6D',
              }}
            >
              Resets daily · {new Date().toLocaleDateString()}
            </span>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              No digital orders placed today yet. Orders placed today in Online Ordering mode appear
              here.
            </p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, visibleOrdersCount).map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl p-4 space-y-2"
                  style={{ backgroundColor: 'var(--dinovo-surface)', border: '1px solid var(--dinovo-border)' }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                        {order.orderRef} · {order.tableNameSnapshot || 'General QR (No table)'} · ₹
                        {order.totalAmount.toFixed(2)}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {new Date(order.createdAt).toLocaleString()} · {order.paymentMethod}
                        {order.notes ? ` · Note: "${order.notes}"` : ''}
                      </p>
                    </div>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void handleOrderStatusChange(order.id, e.target.value as OrderStatusType)
                      }
                      className="rounded-lg bg-[#FBF8EC] px-2.5 py-1.5 text-xs font-semibold"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <ul className="text-xs space-y-1 pt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {order.items.map((item) => (
                      <li key={item.id}>
                        {item.quantity} × {item.itemNameSnapshot} (₹{item.lineTotal.toFixed(2)})
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {orders.length > INITIAL_VISIBLE_ORDERS && (
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  {visibleOrdersCount < orders.length && (
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleOrdersCount((c) => Math.min(orders.length, c + ORDERS_PAGE_STEP))
                      }
                      className="min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                    >
                      Show More ({orders.length - visibleOrdersCount} more)
                    </button>
                  )}
                  {visibleOrdersCount > INITIAL_VISIBLE_ORDERS && (
                    <button
                      type="button"
                      onClick={() => setVisibleOrdersCount(INITIAL_VISIBLE_ORDERS)}
                      className="min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        border: '1px solid var(--dinovo-border-strong)',
                        color: 'var(--dinovo-navy)',
                      }}
                    >
                      Show Less
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recent Activity, Popular Items & Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          className="rounded-xl bg-[#FBF8EC] p-5"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Recent Activity
          </h2>
          {recentActivity.length === 0 ? (
            <p className="mt-4 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              No data available.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {recentActivity.map((item) => (
                <li key={item.id}>{item.summary}</li>
              ))}
            </ul>
          )}
        </div>

        <div
          className="rounded-xl bg-[#FBF8EC] p-5"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Popular Items
          </h2>
          {popularItems.length === 0 ? (
            <p className="mt-4 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              No data available.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {popularItems.map((item) => (
                <li key={item.id} className="flex justify-between">
                  <span>{item.name}</span>
                  <strong>{item.count} ordered</strong>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          className="rounded-xl bg-[#FBF8EC] p-5"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              7-Day Order &amp; Revenue Trends
            </h2>
            <Link
              to="/dashboard/analytics"
              className="text-[11px] font-semibold underline"
              style={{ color: 'var(--dinovo-navy)' }}
            >
              Full Analytics
            </Link>
          </div>
          {restaurant.orderingMode === 'MANUAL' && recentActivity.length === 0 ? (
            <div
              className="mt-4 rounded-lg p-6 text-center text-xs"
              style={{
                backgroundColor: 'var(--dinovo-surface)',
                border: '1px dashed var(--dinovo-border-strong)',
                color: 'var(--dinovo-slate-blue)',
              }}
            >
              Manual waiter ordering active — revenue charts are not fabricated.
            </div>
          ) : dailyTrends.length === 0 || recentActivity.length === 0 ? (
            <div
              className="mt-4 rounded-lg p-6 text-center text-xs"
              style={{
                backgroundColor: 'var(--dinovo-surface)',
                border: '1px dashed var(--dinovo-border-strong)',
                color: 'var(--dinovo-slate-blue)',
              }}
            >
              No data available — charts will render once digital orders are placed.
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <div className="h-28 flex items-end gap-2 pt-2">
                {dailyTrends.map((point) => {
                  const pct = Math.max(8, Math.round((point.orders / maxTrendOrders) * 100));
                  return (
                    <div
                      key={point.date}
                      className="flex-1 flex flex-col items-center gap-1"
                      title={`${point.date}: ${point.orders} order(s), ₹${point.revenue.toFixed(2)}`}
                    >
                      <span className="text-[10px] font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                        {point.orders > 0 ? point.orders : ''}
                      </span>
                      <div className="w-full h-20 flex items-end">
                        <div
                          className="w-full rounded-t-md transition-all"
                          style={{
                            height: point.orders === 0 ? '4px' : `${pct}%`,
                            backgroundColor:
                              point.orders === 0
                                ? 'var(--dinovo-border)'
                                : 'var(--dinovo-navy)',
                          }}
                        />
                      </div>
                      <span className="text-[10px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {point.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
