import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Clock, Info, Sparkles, Star, TrendingUp, Utensils } from 'lucide-react';
import { ProLockGate } from '../../components/ProLockGate';
import { useAuth } from '../../context/AuthContext';
import { isProRestaurant, PRO_HIGHLIGHTS } from '../../lib/plan';
import { ApiError } from '../../services/api';
import {
  analyticsService,
  type AiSummaryResponse,
  type AnalyticsResponse,
} from '../../services/analyticsService';
import { restaurantService } from '../../services/restaurantService';
import type { DashboardOverview, OverviewMetric } from '../../types/dashboard';

export function AnalyticsPage() {
  const { restaurant } = useAuth();
  const isPro = isProRestaurant(restaurant);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lockedByPlan, setLockedByPlan] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiBrief, setAiBrief] = useState<AiSummaryResponse | null>(null);

  const loadAnalytics = useCallback(async (selectedDays: 7 | 30 | 90) => {
    if (!isPro) {
      setLockedByPlan(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setLockedByPlan(false);
    try {
      const [res, ov] = await Promise.all([
        analyticsService.getAnalytics(selectedDays),
        restaurantService.getOverview().catch(() => null),
      ]);
      setData(res);
      setOverview(ov);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setLockedByPlan(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Unable to load analytics.');
      }
    } finally {
      setLoading(false);
    }
  }, [isPro]);

  useEffect(() => {
    void loadAnalytics(days);
  }, [days, loadAnalytics]);

  const handleGenerateAi = async () => {
    setAiLoading(true);
    try {
      const summary = await analyticsService.generateAiSummary(days);
      setAiBrief(summary);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate AI summary.');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-16 rounded-xl bg-[#DAC2B2]/45 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-[#DAC2B2]/45 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (lockedByPlan || !isPro) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            AI Business Analytics
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Revenue trends, peak ordering hours, and AI-generated operational insights.
          </p>
        </div>
        <ProLockGate
          title="Unlock AI Business Analytics & Performance Briefs"
          description="Upgrade to Dinovo Pro to view 7-day, 30-day, and 90-day order and revenue charts, peak-hour dining patterns, popular dish rankings, and Gemini AI executive summaries."
          features={PRO_HIGHLIGHTS.slice(3)}
        />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-[#FBF8EC] p-6 text-sm"
        style={{ border: '1px solid var(--dinovo-border)', color: 'var(--dinovo-navy)' }}
      >
        {error || 'Analytics unavailable.'}
      </div>
    );
  }

  const maxRatingCount = Math.max(1, ...data.engagementInsights.ratingCounts.map((r) => r.count));
  const maxDailyOrders = data.orderAnalytics.available
    ? Math.max(1, ...data.orderAnalytics.dailySeries.map((d) => d.orders))
    : 1;
  const maxHourOrders = data.orderAnalytics.available
    ? Math.max(1, ...data.orderAnalytics.hourlyDistribution.map((h) => h.orders))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            AI Business Analytics
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Grounded insights derived strictly from your restaurant&apos;s recorded PostgreSQL
            menu, feedback, visit, and order data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl p-1 bg-[#FBF8EC]" style={{ border: '1px solid var(--dinovo-border)' }}>
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDays(d);
                  setAiBrief(null);
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: days === d ? 'var(--dinovo-navy)' : 'transparent',
                  color: days === d ? '#F7F2E0' : 'var(--dinovo-slate-blue)',
                }}
              >
                {d}d
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={aiLoading}
            onClick={handleGenerateAi}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {aiLoading ? 'Analyzing...' : 'Generate AI Summary'}
          </button>
        </div>
      </div>

      {/* AI Summary Panel */}
      {aiBrief && (
        <div
          className="rounded-xl bg-[#FBF8EC] p-5 space-y-3"
          style={{ border: '2px solid var(--dinovo-powder-blue)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" style={{ color: 'var(--dinovo-navy)' }} />
              <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                AI Performance Brief ({days} Days)
              </h2>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: 'rgba(112, 123, 109, 0.18)',
                color: 'var(--dinovo-navy)',
              }}
            >
              {aiBrief.model}
            </span>
          </div>
          <p className="text-sm" style={{ color: 'var(--dinovo-navy)' }}>
            {aiBrief.summary}
          </p>
          {aiBrief.recommendations.length > 0 && (
            <ul className="space-y-1.5 text-xs list-disc pl-5" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {aiBrief.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Overall Restaurant Totals (Moved from Overview) */}
      {(() => {
        const lifetimeCards: Array<{ label: string; metric: OverviewMetric }> = [
          {
            label: 'Total Orders',
            metric:
              overview?.metrics.totalOrders ??
              (data.orderAnalytics.available
                ? {
                    value: data.orderAnalytics.totalOrders,
                    displayText: String(data.orderAnalytics.totalOrders),
                    available: true,
                  }
                : {
                    value: null,
                    displayText: 'Unavailable in manual mode',
                    available: false,
                    reason: data.orderAnalytics.reason,
                  }),
          },
          {
            label: 'Total Revenue',
            metric:
              overview?.metrics.totalRevenue ??
              (data.orderAnalytics.available
                ? {
                    value: `₹${data.orderAnalytics.totalRevenue.toFixed(2)}`,
                    displayText: `₹${data.orderAnalytics.totalRevenue.toFixed(2)}`,
                    available: true,
                  }
                : {
                    value: null,
                    displayText: 'Unavailable in manual mode',
                    available: false,
                    reason: data.orderAnalytics.reason,
                  }),
          },
          {
            label: 'Total Customers',
            metric: overview?.metrics.totalCustomers ?? {
              value: data.engagementInsights.totalCustomers,
              displayText: String(data.engagementInsights.totalCustomers),
              available: true,
            },
          },
        ];

        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {lifetimeCards.map((card) => (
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
        );
      })()}

      {/* Honest Ordering Mode Boundary Notice */}
      {!data.orderAnalytics.available && (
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
            <p className="font-bold">Manual Ordering Mode — Sales Analytics Disabled</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {data.orderAnalytics.reason} Menu composition, customer reviews, and verified visits
              below remain live and grounded.
            </p>
          </div>
        </div>
      )}

      {/* Grounded Insights Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.insights.map((insight) => (
          <div
            key={insight.id}
            className="rounded-xl bg-[#FBF8EC] p-4 space-y-1.5"
            style={{ border: '1px solid var(--dinovo-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{
                  backgroundColor:
                    insight.severity === 'positive'
                      ? 'rgba(112, 123, 109, 0.16)'
                      : insight.severity === 'attention'
                      ? 'rgba(191, 137, 127, 0.22)'
                      : 'rgba(112, 123, 109, 0.16)',
                  color: insight.severity === 'positive' ? '#707B6D' : 'var(--dinovo-navy)',
                }}
              >
                {insight.category.replace('_', ' ')}
              </span>
            </div>
            <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              {insight.title}
            </p>
            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {insight.detail}
            </p>
          </div>
        ))}
      </div>

      {/* Mode B Sales & Order Charts */}
      {data.orderAnalytics.available && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-[#FBF8EC] p-4" style={{ border: '1px solid var(--dinovo-border)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Valid Orders ({days}d)
              </p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--dinovo-navy)' }}>
                {data.orderAnalytics.totalOrders}
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Prev {days}d: {data.orderAnalytics.previousPeriodOrders}
              </p>
            </div>
            <div className="rounded-xl bg-[#FBF8EC] p-4" style={{ border: '1px solid var(--dinovo-border)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Revenue ({days}d)
              </p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--dinovo-navy)' }}>
                ₹{data.orderAnalytics.totalRevenue.toFixed(2)}
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                {data.orderAnalytics.revenueGrowthPct === null
                  ? 'No prior period baseline'
                  : `${data.orderAnalytics.revenueGrowthPct >= 0 ? '+' : ''}${
                      data.orderAnalytics.revenueGrowthPct
                    }% vs prior ${days}d`}
              </p>
            </div>
            <div className="rounded-xl bg-[#FBF8EC] p-4" style={{ border: '1px solid var(--dinovo-border)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Average Order Value
              </p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--dinovo-navy)' }}>
                ₹{data.orderAnalytics.averageOrderValue.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl bg-[#FBF8EC] p-4" style={{ border: '1px solid var(--dinovo-border)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Repeat Visitors
              </p>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--dinovo-navy)' }}>
                {data.engagementInsights.repeatCustomers} / {data.engagementInsights.totalCustomers}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Order Trend Chart */}
            <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-3" style={{ border: '1px solid var(--dinovo-border)' }}>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" style={{ color: 'var(--dinovo-navy)' }} />
                <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Daily Order Volume (Last {data.orderAnalytics.dailySeries.length} Days)
                </h2>
              </div>
              <div className="h-36 flex items-end gap-1.5 pt-2">
                {data.orderAnalytics.dailySeries.map((pt) => {
                  const pct = Math.max(6, Math.round((pt.orders / maxDailyOrders) * 100));
                  return (
                    <div
                      key={pt.date}
                      className="flex-1 flex flex-col items-center gap-1"
                      title={`${pt.date}: ${pt.orders} order(s) · ₹${pt.revenue.toFixed(2)}`}
                    >
                      <span className="text-[10px] font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                        {pt.orders > 0 ? pt.orders : ''}
                      </span>
                      <div className="w-full h-24 flex items-end">
                        <div
                          className="w-full rounded-t"
                          style={{
                            height: pt.orders === 0 ? '4px' : `${pct}%`,
                            backgroundColor:
                              pt.orders === 0 ? 'var(--dinovo-border)' : 'var(--dinovo-navy)',
                          }}
                        />
                      </div>
                      <span className="text-[9px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {pt.date.slice(8)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Peak Hours Histogram */}
            <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-3" style={{ border: '1px solid var(--dinovo-border)' }}>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" style={{ color: 'var(--dinovo-navy)' }} />
                <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Peak Ordering Hours (00:00 – 23:00)
                </h2>
              </div>
              <div className="h-36 flex items-end gap-1 pt-2">
                {data.orderAnalytics.hourlyDistribution.map((bucket) => {
                  const pct = Math.max(6, Math.round((bucket.orders / maxHourOrders) * 100));
                  return (
                    <div
                      key={bucket.hour}
                      className="flex-1 flex flex-col items-center gap-1"
                      title={`${String(bucket.hour).padStart(2, '0')}:00 — ${bucket.orders} order(s)`}
                    >
                      <div className="w-full h-24 flex items-end">
                        <div
                          className="w-full rounded-t"
                          style={{
                            height: bucket.orders === 0 ? '4px' : `${pct}%`,
                            backgroundColor:
                              bucket.orders === 0
                                ? 'var(--dinovo-border)'
                                : 'var(--dinovo-powder-blue)',
                          }}
                        />
                      </div>
                      <span className="text-[8px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {bucket.hour % 4 === 0 ? bucket.hour : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Best Sellers, Least Sellers, Popular Categories & Combos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-2.5" style={{ border: '1px solid var(--dinovo-border)' }}>
              <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Best-Selling Items
              </h3>
              {data.orderAnalytics.bestSellingItems.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  No item sales recorded in this period.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.orderAnalytics.bestSellingItems.map((i) => (
                    <li key={i.name} className="flex justify-between">
                      <span className="font-medium" style={{ color: 'var(--dinovo-navy)' }}>
                        {i.name}
                      </span>
                      <span style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {i.quantity} sold · ₹{i.revenue.toFixed(0)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-2.5" style={{ border: '1px solid var(--dinovo-border)' }}>
              <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Least-Ordered Menu Items
              </h3>
              {data.orderAnalytics.leastSellingItems.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  No menu items to compare.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.orderAnalytics.leastSellingItems.map((i) => (
                    <li key={i.name} className="flex justify-between">
                      <span className="font-medium" style={{ color: 'var(--dinovo-navy)' }}>
                        {i.name}
                      </span>
                      <span style={{ color: 'var(--dinovo-slate-blue)' }}>{i.quantity} sold</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-2.5" style={{ border: '1px solid var(--dinovo-border)' }}>
              <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Frequent Dish Pairings
              </h3>
              {data.orderAnalytics.frequentCombos.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Not enough multi-item orders yet to detect combos.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.orderAnalytics.frequentCombos.map((c) => (
                    <li key={c.pair} className="flex justify-between">
                      <span className="font-medium" style={{ color: 'var(--dinovo-navy)' }}>
                        {c.pair}
                      </span>
                      <span style={{ color: 'var(--dinovo-slate-blue)' }}>{c.count}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Always-Available Menu Composition & Customer Feedback Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-3" style={{ border: '1px solid var(--dinovo-border)' }}>
          <div className="flex items-center gap-2">
            <Utensils className="h-4 w-4" style={{ color: 'var(--dinovo-navy)' }} />
            <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              Menu Structure &amp; Pricing ({data.restaurant.totalMenuItems} items)
            </h2>
          </div>
          <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Veg: <strong>{data.menuInsights.vegCount}</strong> · Non-Veg:{' '}
            <strong>{data.menuInsights.nonVegCount}</strong> · Unavailable:{' '}
            <strong>{data.menuInsights.unavailableCount}</strong>
          </p>
          {data.menuInsights.categoryBreakdown.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              No categories created yet.
            </p>
          ) : (
            <div className="space-y-2 pt-1">
              {data.menuInsights.categoryBreakdown.map((cat) => (
                <div
                  key={cat.categoryName}
                  className="rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                  style={{ backgroundColor: 'var(--dinovo-surface)' }}
                >
                  <span className="font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                    {cat.categoryName}
                  </span>
                  <span style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {cat.availableCount}/{cat.itemCount} available · Avg ₹{cat.avgPrice.toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[#FBF8EC] p-5 space-y-3" style={{ border: '1px solid var(--dinovo-border)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4" style={{ color: 'var(--dinovo-navy)' }} />
              <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Customer Satisfaction &amp; Loyalty
              </h2>
            </div>
            <span className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
              {data.engagementInsights.averageRating !== null
                ? `${data.engagementInsights.averageRating} ★ Avg`
                : 'No ratings yet'}
            </span>
          </div>

          <div className="space-y-1.5">
            {data.engagementInsights.ratingCounts.map((row) => {
              const widthPct = Math.round((row.count / maxRatingCount) * 100);
              return (
                <div key={row.stars} className="flex items-center gap-2 text-xs">
                  <span className="w-8 font-medium">{row.stars} ★</span>
                  <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--dinovo-surface)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: row.count === 0 ? '0%' : `${widthPct}%`,
                        backgroundColor: 'var(--dinovo-navy)',
                      }}
                    />
                  </div>
                  <span className="w-6 text-right" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>

          <div
            className="pt-2 flex flex-wrap gap-4 text-xs"
            style={{ borderTop: '1px solid var(--dinovo-border)', color: 'var(--dinovo-slate-blue)' }}
          >
            <span>
              <BarChart3 className="h-3.5 w-3.5 inline mr-1" />
              Visits: <strong>{data.engagementInsights.verifiedVisitsTotal}</strong>
            </span>
            <span>
              Waiter Calls: <strong>{data.engagementInsights.totalWaiterCalls}</strong> (
              {data.engagementInsights.pendingWaiterCalls} pending)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
