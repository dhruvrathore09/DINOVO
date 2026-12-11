import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { env } from '../config/env.js';

export type AnalyticsPeriodDays = 7 | 30 | 90;

export interface GroundedInsight {
  id: string;
  category: 'MENU' | 'FEEDBACK' | 'LOYALTY' | 'SALES' | 'MODE_NOTICE';
  severity: 'positive' | 'info' | 'attention';
  title: string;
  detail: string;
}

function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function buildRestaurantAnalytics(
  restaurantId: string,
  periodDays: AnalyticsPeriodDays = 30,
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, name: true, slug: true, orderingMode: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const now = new Date();
  const currentStart = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);
  const previousStart = new Date(now.getTime() - periodDays * 2 * 24 * 60 * 60 * 1000);

  const [categories, menuItems, tables, reviews, customers, waiterCalls, currentOrders, previousOrders] =
    await Promise.all([
      db.category.findMany({
        where: { restaurantId },
        orderBy: { displayOrder: 'asc' },
        select: { id: true, name: true, isActive: true },
      }),
      db.menuItem.findMany({
        where: { restaurantId },
        select: {
          id: true,
          categoryId: true,
          name: true,
          price: true,
          isVeg: true,
          isAvailable: true,
          isRecommended: true,
        },
      }),
      db.restaurantTable.findMany({
        where: { restaurantId },
        select: { id: true, isActive: true },
      }),
      db.review.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        select: { id: true, rating: true, comment: true, reviewerName: true, createdAt: true },
      }),
      db.customer.findMany({
        where: { restaurantId },
        select: {
          id: true,
          totalVisits: true,
          totalSpend: true,
          loyaltyPoints: true,
          currentStreak: true,
        },
      }),
      db.waiterCall.findMany({
        where: { restaurantId },
        select: { id: true, status: true },
      }),
      db.order.findMany({
        where: { restaurantId, createdAt: { gte: currentStart } },
        include: { items: true },
      }),
      db.order.findMany({
        where: {
          restaurantId,
          status: { not: 'CANCELLED' },
          createdAt: { gte: previousStart, lt: currentStart },
        },
        select: { id: true, totalAmount: true },
      }),
    ]);

  // Menu breakdown (always available in both modes)
  const catMap = new Map<string, string>(categories.map((c) => [c.id, c.name]));
  const catStatsMap = new Map<
    string,
    { categoryName: string; itemCount: number; availableCount: number; priceSum: number }
  >();
  for (const cat of categories) {
    catStatsMap.set(cat.id, {
      categoryName: cat.name,
      itemCount: 0,
      availableCount: 0,
      priceSum: 0,
    });
  }
  let vegCount = 0;
  let nonVegCount = 0;
  const unavailableItems: Array<{ id: string; name: string }> = [];

  for (const item of menuItems) {
    if (item.isVeg) vegCount += 1;
    else nonVegCount += 1;
    if (!item.isAvailable) unavailableItems.push({ id: item.id, name: item.name });

    const entry = catStatsMap.get(item.categoryId);
    if (entry) {
      entry.itemCount += 1;
      if (item.isAvailable) entry.availableCount += 1;
      entry.priceSum += Number(item.price);
    }
  }

  const categoryBreakdown = Array.from(catStatsMap.values()).map((c) => ({
    categoryName: c.categoryName,
    itemCount: c.itemCount,
    availableCount: c.availableCount,
    avgPrice: c.itemCount > 0 ? Number((c.priceSum / c.itemCount).toFixed(2)) : 0,
  }));

  // Review distribution (always available in both modes)
  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : null;
  const lowRatedReviews = reviews.filter((r) => r.rating <= 3).slice(0, 5);

  // Customer & Loyalty engagement (always available in both modes)
  const totalCustomers = customers.length;
  const repeatCustomers = customers.filter((c) => c.totalVisits >= 2).length;
  const verifiedVisitsTotal = customers.reduce((sum, c) => sum + c.totalVisits, 0);
  const pendingWaiterCalls = waiterCalls.filter((w) => w.status === 'PENDING').length;

  // Order & Revenue Analytics (strictly gated on real recorded digital orders / ONLINE mode)
  const validCurrentOrders = currentOrders.filter((o) => o.status !== 'CANCELLED');
  const hasRecordedOrders = currentOrders.length > 0 || previousOrders.length > 0;
  const orderDataAvailable = restaurant.orderingMode === 'ONLINE' || hasRecordedOrders;

  const dailyBuckets = new Map<string, { orders: number; revenue: number }>();
  const chartDays = Math.min(periodDays, 14);
  for (let i = chartDays - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    dailyBuckets.set(utcDateKey(d), { orders: 0, revenue: 0 });
  }

  const itemSales = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const item of menuItems) {
    itemSales.set(item.name, { name: item.name, quantity: 0, revenue: 0 });
  }
  const categoryRevenueMap = new Map<string, { categoryName: string; quantity: number; revenue: number }>();
  const itemCategoryLookup = new Map<string, string>();
  for (const item of menuItems) {
    itemCategoryLookup.set(item.id, catMap.get(item.categoryId) || 'Uncategorized');
  }

  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0 }));
  const comboCounts = new Map<string, number>();

  let totalRevenue = 0;
  for (const order of validCurrentOrders) {
    const orderTotal = Number(order.totalAmount);
    totalRevenue += orderTotal;

    const key = utcDateKey(order.createdAt);
    const dayBucket = dailyBuckets.get(key);
    if (dayBucket) {
      dayBucket.orders += 1;
      dayBucket.revenue = Number((dayBucket.revenue + orderTotal).toFixed(2));
    }

    const hour = order.createdAt.getHours();
    hourlyCounts[hour].orders += 1;

    const distinctNames: string[] = [];
    for (const line of order.items) {
      const existing = itemSales.get(line.itemNameSnapshot) ?? {
        name: line.itemNameSnapshot,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += line.quantity;
      existing.revenue = Number((existing.revenue + Number(line.lineTotal)).toFixed(2));
      itemSales.set(line.itemNameSnapshot, existing);

      if (!distinctNames.includes(line.itemNameSnapshot)) {
        distinctNames.push(line.itemNameSnapshot);
      }

      const catName =
        (line.menuItemId ? itemCategoryLookup.get(line.menuItemId) : null) || 'Menu Item';
      const catRev = categoryRevenueMap.get(catName) ?? {
        categoryName: catName,
        quantity: 0,
        revenue: 0,
      };
      catRev.quantity += line.quantity;
      catRev.revenue = Number((catRev.revenue + Number(line.lineTotal)).toFixed(2));
      categoryRevenueMap.set(catName, catRev);
    }

    distinctNames.sort();
    for (let i = 0; i < distinctNames.length; i += 1) {
      for (let j = i + 1; j < distinctNames.length; j += 1) {
        const pair = `${distinctNames[i]} + ${distinctNames[j]}`;
        comboCounts.set(pair, (comboCounts.get(pair) || 0) + 1);
      }
    }
  }

  const prevRevenue = previousOrders.reduce((s, o) => s + Number(o.totalAmount), 0);
  const revenueGrowthPct =
    prevRevenue > 0
      ? Number((((totalRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1))
      : null;

  const sortedItems = Array.from(itemSales.values()).sort((a, b) => b.quantity - a.quantity);
  const bestSellingItems = sortedItems.filter((i) => i.quantity > 0).slice(0, 5);
  const leastSellingItems = [...sortedItems]
    .sort((a, b) => a.quantity - b.quantity)
    .slice(0, 5);

  const popularCategories = Array.from(categoryRevenueMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const frequentCombos = Array.from(comboCounts.entries())
    .map(([pair, count]) => ({ pair, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const peakHourEntry = [...hourlyCounts].sort((a, b) => b.orders - a.orders)[0];

  // Grounded Insights Generator
  const insights: GroundedInsight[] = [];

  if (menuItems.length === 0) {
    insights.push({
      id: 'menu-empty',
      category: 'MENU',
      severity: 'attention',
      title: 'No menu items added yet',
      detail: 'Add categories and dishes in Menu Management so diners can browse your QR menu.',
    });
  } else if (unavailableItems.length > 0) {
    insights.push({
      id: 'menu-unavailable',
      category: 'MENU',
      severity: 'info',
      title: `${unavailableItems.length} item(s) marked unavailable`,
      detail: `Currently hidden from ordering/available stock: ${unavailableItems
        .slice(0, 3)
        .map((i) => i.name)
        .join(', ')}.`,
    });
  }

  if (reviews.length > 0 && avgRating !== null) {
    insights.push({
      id: 'reviews-avg',
      category: 'FEEDBACK',
      severity: avgRating >= 4 ? 'positive' : 'attention',
      title: `Customer rating is ${avgRating}/5 across ${reviews.length} review(s)`,
      detail:
        lowRatedReviews.length > 0
          ? `${lowRatedReviews.length} review(s) rated 3 stars or lower — respond directly in Reviews & Feedback.`
          : 'Feedback has been consistently positive across recent submissions.',
    });
  } else {
    insights.push({
      id: 'reviews-none',
      category: 'FEEDBACK',
      severity: 'info',
      title: 'No customer reviews collected yet',
      detail: 'Guests can submit reviews via the top-right menu on your QR digital menu.',
    });
  }

  if (totalCustomers > 0) {
    const repeatPct = Math.round((repeatCustomers / totalCustomers) * 100);
    insights.push({
      id: 'loyalty-repeat',
      category: 'LOYALTY',
      severity: 'positive',
      title: `${totalCustomers} tracked customer(s) · ${repeatCustomers} repeat visitor(s) (${repeatPct}%)`,
      detail: `${verifiedVisitsTotal} qualifying visit(s) recorded in this restaurant.`,
    });
  }

  if (!orderDataAvailable) {
    insights.push({
      id: 'manual-mode-boundary',
      category: 'MODE_NOTICE',
      severity: 'info',
      title: 'Revenue, best-seller & peak-hour insights require Online Ordering',
      detail:
        'Your restaurant is in Manual Waiter Ordering mode with no recorded digital orders. Dinovo shows menu, review, and verified visit insights without fabricating sales statistics.',
    });
  } else if (validCurrentOrders.length === 0) {
    insights.push({
      id: 'orders-zero',
      category: 'SALES',
      severity: 'info',
      title: `No online orders recorded in the last ${periodDays} days`,
      detail: 'Once guests confirm orders through Mode B checkout, revenue and peak-hour trends will update here.',
    });
  } else {
    if (bestSellingItems.length > 0) {
      insights.push({
        id: 'top-seller',
        category: 'SALES',
        severity: 'positive',
        title: `Best seller: ${bestSellingItems[0].name} (${bestSellingItems[0].quantity} ordered)`,
        detail: `Generated ₹${bestSellingItems[0].revenue.toFixed(2)} across the selected ${periodDays}-day window.`,
      });
    }
    if (peakHourEntry && peakHourEntry.orders > 0) {
      const hh = String(peakHourEntry.hour).padStart(2, '0');
      insights.push({
        id: 'peak-hour',
        category: 'SALES',
        severity: 'info',
        title: `Peak ordering hour: ${hh}:00 – ${hh}:59`,
        detail: `${peakHourEntry.orders} digital order(s) placed during this hour in the last ${periodDays} days.`,
      });
    }
    if (revenueGrowthPct !== null) {
      insights.push({
        id: 'rev-growth',
        category: 'SALES',
        severity: revenueGrowthPct >= 0 ? 'positive' : 'attention',
        title: `Revenue ${revenueGrowthPct >= 0 ? 'up' : 'down'} ${Math.abs(revenueGrowthPct)}% vs previous ${periodDays} days`,
        detail: `Current period: ₹${totalRevenue.toFixed(2)} vs previous period: ₹${prevRevenue.toFixed(2)}.`,
      });
    }
    if (frequentCombos.length > 0) {
      insights.push({
        id: 'combo-pattern',
        category: 'SALES',
        severity: 'positive',
        title: `Frequent pairing: ${frequentCombos[0].pair}`,
        detail: `Ordered together in ${frequentCombos[0].count} order(s) — consider featuring this combination in Offers & Discounts.`,
      });
    }
  }

  return {
    restaurant: {
      name: restaurant.name,
      slug: restaurant.slug,
      orderingMode: restaurant.orderingMode,
      totalMenuItems: menuItems.length,
      activeCategories: categories.filter((c) => c.isActive).length,
      totalTables: tables.length,
      activeTables: tables.filter((t) => t.isActive).length,
    },
    periodDays,
    menuInsights: {
      vegCount,
      nonVegCount,
      unavailableCount: unavailableItems.length,
      unavailableItems,
      categoryBreakdown,
    },
    engagementInsights: {
      totalReviews: reviews.length,
      averageRating: avgRating,
      ratingCounts,
      totalCustomers,
      repeatCustomers,
      verifiedVisitsTotal,
      pendingWaiterCalls,
      totalWaiterCalls: waiterCalls.length,
    },
    orderAnalytics: orderDataAvailable
      ? {
          available: true as const,
          totalOrders: validCurrentOrders.length,
          cancelledOrders: currentOrders.filter((o) => o.status === 'CANCELLED').length,
          totalRevenue: Number(totalRevenue.toFixed(2)),
          averageOrderValue:
            validCurrentOrders.length > 0
              ? Number((totalRevenue / validCurrentOrders.length).toFixed(2))
              : 0,
          previousPeriodOrders: previousOrders.length,
          previousPeriodRevenue: Number(prevRevenue.toFixed(2)),
          revenueGrowthPct,
          dailySeries: Array.from(dailyBuckets.entries()).map(([date, stats]) => ({
            date,
            orders: stats.orders,
            revenue: stats.revenue,
          })),
          bestSellingItems,
          leastSellingItems,
          popularCategories,
          hourlyDistribution: hourlyCounts,
          frequentCombos,
        }
      : {
          available: false as const,
          reason:
            'Digital order analytics (revenue, sales trends, best/least sellers, peak hours, and combos) require Online Ordering mode.',
        },
    insights,
  };
}

export async function generateAiBusinessSummary(
  restaurantId: string,
  periodDays: AnalyticsPeriodDays = 30,
  db = defaultPrisma
) {
  const analytics = await buildRestaurantAnalytics(restaurantId, periodDays, db);

  const deterministicBullets = analytics.insights.map((i) => `${i.title}: ${i.detail}`);

  if (!env.geminiApiKey) {
    return {
      source: 'grounded-analytics' as const,
      model: 'dinovo-grounded-v1',
      summary:
        analytics.restaurant.orderingMode === 'MANUAL' && !analytics.orderAnalytics.available
          ? `${analytics.restaurant.name} is operating in Manual Waiter Ordering mode with ${analytics.restaurant.totalMenuItems} menu item(s), ${analytics.engagementInsights.totalCustomers} tracked customer(s), and ${analytics.engagementInsights.totalReviews} review(s). Sales and order metrics are omitted because digital ordering is not enabled.`
          : `${analytics.restaurant.name} recorded ${analytics.orderAnalytics.available ? analytics.orderAnalytics.totalOrders : 0} valid digital order(s) totalling ₹${analytics.orderAnalytics.available ? analytics.orderAnalytics.totalRevenue.toFixed(2) : '0.00'} over the last ${periodDays} days, alongside ${analytics.engagementInsights.totalReviews} customer review(s).`,
      recommendations: deterministicBullets,
    };
  }

  try {
    const promptPayload = {
      restaurant: analytics.restaurant,
      periodDays: analytics.periodDays,
      menuSummary: {
        vegCount: analytics.menuInsights.vegCount,
        nonVegCount: analytics.menuInsights.nonVegCount,
        unavailableCount: analytics.menuInsights.unavailableCount,
      },
      engagement: analytics.engagementInsights,
      orderAnalytics: analytics.orderAnalytics.available
        ? {
            totalOrders: analytics.orderAnalytics.totalOrders,
            totalRevenue: analytics.orderAnalytics.totalRevenue,
            averageOrderValue: analytics.orderAnalytics.averageOrderValue,
            bestSellingItems: analytics.orderAnalytics.bestSellingItems,
            leastSellingItems: analytics.orderAnalytics.leastSellingItems,
            frequentCombos: analytics.orderAnalytics.frequentCombos,
          }
        : { available: false, reason: analytics.orderAnalytics.reason },
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        env.geminiApiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are Dinovo's grounded restaurant business analyst. Summarize performance using ONLY facts in the JSON below. NEVER invent sales, revenue, or customer counts. Return strict JSON: {"summary": string, "recommendations": string[]}.\n\nDATA:\n${JSON.stringify(
                    promptPayload
                  )}`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (response.ok) {
      const json = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const parsed = JSON.parse(rawText) as {
          summary?: string;
          recommendations?: string[];
        };
        if (parsed.summary && Array.isArray(parsed.recommendations)) {
          return {
            source: 'gemini' as const,
            model: 'gemini-2.5-flash',
            summary: parsed.summary,
            recommendations: parsed.recommendations.slice(0, 5),
          };
        }
      }
    }
  } catch {
    // Fall back safely to deterministic grounded analytics if Gemini API fails or is unreachable
  }

  return {
    source: 'grounded-analytics' as const,
    model: 'dinovo-grounded-v1',
    summary:
      analytics.restaurant.orderingMode === 'MANUAL' && !analytics.orderAnalytics.available
        ? `${analytics.restaurant.name} is operating in Manual Waiter Ordering mode with ${analytics.restaurant.totalMenuItems} menu item(s), ${analytics.engagementInsights.totalCustomers} tracked customer(s), and ${analytics.engagementInsights.totalReviews} review(s). Sales and order metrics are omitted because digital ordering is not enabled.`
        : `${analytics.restaurant.name} recorded ${analytics.orderAnalytics.available ? analytics.orderAnalytics.totalOrders : 0} valid digital order(s) totalling ₹${analytics.orderAnalytics.available ? analytics.orderAnalytics.totalRevenue.toFixed(2) : '0.00'} over the last ${periodDays} days.`,
    recommendations: deterministicBullets,
  };
}
