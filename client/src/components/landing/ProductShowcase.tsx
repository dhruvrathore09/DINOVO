import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  LayoutDashboard,
  QrCode,
  Search,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { DishThumbnail } from './DishThumbnail';

type ShowcaseTabId = 'dashboard' | 'menu' | 'tables' | 'analytics' | 'customer' | 'offline';

const SHOWCASE_TABS: Array<{
  id: ShowcaseTabId;
  label: string;
  icon: typeof LayoutDashboard;
  caption: string;
}> = [
  {
    id: 'dashboard',
    label: 'Owner Dashboard',
    icon: LayoutDashboard,
    caption:
      'Centralized SaaS overview for restaurant metrics, ordering mode status, waiter calls, and activity.',
  },
  {
    id: 'menu',
    label: 'Menu Management',
    icon: BookOpen,
    caption:
      'Create categories, edit prices, mark veg/non-veg items, and toggle availability anytime.',
  },
  {
    id: 'tables',
    label: 'Table Management & QRs',
    icon: QrCode,
    caption:
      'One unique, secure QR code per table plus one optional general restaurant QR with printable PDF.',
  },
  {
    id: 'analytics',
    label: 'AI Analytics',
    icon: BarChart3,
    caption:
      'Data-grounded menu, customer feedback, loyalty, peak hour, and sales insights tailored to your ordering mode.',
  },
  {
    id: 'customer',
    label: 'Customer Digital Menu',
    icon: Smartphone,
    caption:
      'Mobile-first restaurant menu with automatic table identification, loyalty streaks, and zero app download.',
  },
  {
    id: 'offline',
    label: 'Offline Menu Experience',
    icon: WifiOff,
    caption:
      'Previously loaded menus remain accessible offline via PWA caching with clear sync status and timestamps.',
  },
];

export function ProductShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('dashboard');
  const currentTab = SHOWCASE_TABS.find((t) => t.id === activeTab)!;

  return (
    <section
      aria-label="Product showcase"
      className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: 'var(--dinovo-surface)',
        borderTop: '1px solid var(--dinovo-border)',
        borderBottom: '1px solid var(--dinovo-border)',
      }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(226, 202, 216, 0.5)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Product Preview
          </span>
          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Take a Look Inside Dinovo.
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Explore how owners and diners interact across Dinovo&apos;s workspace using sample
            interface screens.
          </p>
        </div>

        {/* Interactive Tab Buttons */}
        <div
          className="mt-10 flex flex-wrap justify-center gap-2.5"
          role="tablist"
          aria-label="Product interface previews"
        >
          {SHOWCASE_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: selected ? 'var(--dinovo-navy)' : 'var(--dinovo-white)',
                  color: selected ? 'var(--dinovo-white)' : 'var(--dinovo-slate-blue)',
                  border: selected
                    ? '1px solid var(--dinovo-navy)'
                    : '1px solid var(--dinovo-border)',
                }}
              >
                <Icon
                  className="h-4 w-4"
                  style={{
                    color: selected ? 'var(--dinovo-powder-blue)' : 'var(--dinovo-slate-blue)',
                  }}
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Mockup Frame */}
        <div
          className="mt-8 rounded-3xl bg-white p-5 sm:p-8 shadow-sm"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6" style={{ borderBottom: '1px solid var(--dinovo-border)' }}>
            <p className="text-sm font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {currentTab.caption}
            </p>
            <span
              className="self-start sm:self-auto shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: 'rgba(135, 167, 208, 0.22)',
                color: 'var(--dinovo-navy)',
              }}
            >
              Sample Interface Preview
            </span>
          </div>

          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className="lg:col-span-3 rounded-2xl p-4 space-y-2"
                style={{ backgroundColor: 'var(--dinovo-charcoal-navy)', color: 'var(--dinovo-white)' }}
              >
                <p className="text-xs font-bold tracking-wider px-2 pb-2" style={{ color: 'var(--dinovo-powder-blue)' }}>
                  DINOVO MANAGER
                </p>
                {['Dashboard', 'Menu Management', 'Category Management', 'Table Management', 'Customers & Loyalty', 'Settings'].map(
                  (item, idx) => (
                    <div
                      key={item}
                      className="rounded-xl px-3 py-2 text-xs font-medium"
                      style={{
                        backgroundColor: idx === 0 ? 'rgba(135, 167, 208, 0.2)' : 'transparent',
                        color: idx === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.72)',
                      }}
                    >
                      {item}
                    </div>
                  )
                )}
              </div>

              <div className="lg:col-span-9 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Active Menu Items', value: '42' },
                    { label: 'Published Categories', value: '6' },
                    { label: 'Active Table QRs', value: '16' },
                    { label: 'Operating Mode', value: 'Manual / Online' },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl p-4"
                      style={{ backgroundColor: 'var(--dinovo-surface)' }}
                    >
                      <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {stat.label}
                      </p>
                      <p className="text-lg font-bold mt-1" style={{ color: 'var(--dinovo-navy)' }}>
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: 'rgba(226, 202, 216, 0.25)',
                    border: '1px solid rgba(193, 141, 180, 0.35)',
                  }}
                >
                  <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    Honest Operational Reporting
                  </p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    In Manual Waiter Ordering mode, Dinovo clearly separates unavailable digital
                    order totals from ₹0—never displaying fabricated sales or revenue figures.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'menu' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {['All Categories', 'Starters', 'Main Course', 'Indian Breads', 'Beverages'].map(
                    (cat, idx) => (
                      <span
                        key={cat}
                        className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
                        style={{
                          backgroundColor:
                            idx === 0 ? 'var(--dinovo-navy)' : 'var(--dinovo-surface-alt)',
                          color: idx === 0 ? '#FFFFFF' : 'var(--dinovo-slate-blue)',
                        }}
                      >
                        {cat}
                      </span>
                    )
                  )}
                </div>
                <span
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--dinovo-powder-blue)',
                    color: 'var(--dinovo-navy)',
                  }}
                >
                  + Add Food Item
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { key: 'paneer-tikka', name: 'Smoked Paneer Tikka', cat: 'Starters', price: '₹260', status: 'Available' },
                  { key: 'butter-chicken', name: 'Classic Butter Chicken', cat: 'Main Course', price: '₹360', status: 'Available' },
                  { key: 'dal-makhani', name: 'Slow-Simmered Dal Makhani', cat: 'Main Course', price: '₹290', status: 'Recommended' },
                  { key: 'masala-chai', name: 'Kadak Masala Chai', cat: 'Beverages', price: '₹80', status: 'Available' },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl p-3.5 flex items-center justify-between gap-3"
                    style={{ border: '1px solid var(--dinovo-border)' }}
                  >
                    <div className="flex items-center gap-3">
                      <DishThumbnail dishKey={item.key} alt={item.name} size="sm" />
                      <div>
                        <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                          {item.name}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                          {item.cat} · {item.status}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'tables' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { name: 'Table 01', status: 'Active QR', note: 'Identifies Table 01 automatically' },
                { name: 'Table 02', status: 'Active QR', note: 'Identifies Table 02 automatically' },
                { name: 'Table 03', status: 'Active QR', note: 'Identifies Table 03 automatically' },
                { name: 'General Restaurant QR', status: 'Optional', note: 'For reception, entrance & flyers' },
              ].map((table, idx) => (
                <div
                  key={table.name}
                  className="rounded-2xl p-4 text-center space-y-3"
                  style={{
                    backgroundColor:
                      idx === 3 ? 'rgba(226, 202, 216, 0.25)' : 'var(--dinovo-surface)',
                    border: '1px solid var(--dinovo-border)',
                  }}
                >
                  <div
                    className="mx-auto h-20 w-20 rounded-xl bg-white flex items-center justify-center"
                    style={{ border: '1px solid var(--dinovo-border)' }}
                  >
                    <QrCode className="h-12 w-12" style={{ color: 'var(--dinovo-navy)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      {table.name}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      {table.note}
                    </p>
                  </div>
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'rgba(135, 167, 208, 0.28)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    {table.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'customer' && (
            <div className="max-w-md mx-auto rounded-3xl p-4 bg-white shadow-md" style={{ border: '2px solid var(--dinovo-navy)' }}>
              <div
                className="rounded-2xl p-4 mb-3"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#FFFFFF' }}
              >
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold mb-2"
                  style={{
                    backgroundColor: 'var(--dinovo-powder-blue)',
                    color: 'var(--dinovo-navy)',
                  }}
                >
                  Table 2 · Identified Automatically
                </span>
                <p className="text-lg font-bold">Spice Garden Café</p>
                <p className="text-xs mt-1" style={{ color: 'var(--dinovo-soft-pink)' }}>
                  Browse dishes, search categories, and order via waiter or online.
                </p>
              </div>
              <div
                className="rounded-xl px-3 py-2 mb-3 flex items-center gap-2 text-xs"
                style={{ backgroundColor: 'var(--dinovo-surface)', color: 'var(--dinovo-slate-blue)' }}
              >
                <Search className="h-3.5 w-3.5" />
                Search menu items...
              </div>
              <div className="space-y-2.5">
                <div className="rounded-xl p-3 flex items-center justify-between" style={{ border: '1px solid var(--dinovo-border)' }}>
                  <div className="flex items-center gap-3">
                    <DishThumbnail dishKey="paneer-tikka" alt="Smoked Paneer Tikka" size="sm" />
                    <div>
                      <p className="text-xs font-bold">Smoked Paneer Tikka</p>
                      <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>₹260</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                    View Dish
                  </span>
                </div>
                <div className="rounded-xl p-3 flex items-center justify-between" style={{ border: '1px solid var(--dinovo-border)' }}>
                  <div className="flex items-center gap-3">
                    <DishThumbnail dishKey="garlic-naan" alt="Roasted Garlic Naan" size="sm" />
                    <div>
                      <p className="text-xs font-bold">Roasted Garlic Naan</p>
                      <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>₹75</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                    View Dish
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 rounded-2xl p-5 space-y-3" style={{ border: '1px solid var(--dinovo-border)' }}>
                <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Sample AI Business Brief (Grounded in Restaurant Data)
                </p>
                <div className="space-y-2 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  <p className="rounded-xl p-3" style={{ backgroundColor: 'var(--dinovo-surface)' }}>
                    <strong style={{ color: 'var(--dinovo-navy)' }}>Popular Item:</strong> Paneer
                    Tikka accounts for the highest orders during evening hours (19:00 – 21:59).
                  </p>
                  <p className="rounded-xl p-3" style={{ backgroundColor: 'var(--dinovo-surface)' }}>
                    <strong style={{ color: 'var(--dinovo-navy)' }}>Manual Mode Notice:</strong>{' '}
                    When Online Ordering is off, Dinovo summarizes menu coverage, reviews, and
                    verified customer visits without inventing revenue charts.
                  </p>
                </div>
              </div>
              <div
                className="rounded-2xl p-5 space-y-2"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#FFFFFF' }}
              >
                <p className="text-xs font-semibold opacity-80">Rating &amp; Loyalty</p>
                <p className="text-2xl font-extrabold">Sample Metrics</p>
                <p className="text-xs opacity-80">
                  Tracks 5-star review trends, repeat visitors, and dish pairings automatically.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'offline' && (
            <div className="max-w-lg mx-auto space-y-4">
              <div
                className="rounded-2xl p-4 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'rgba(226, 202, 216, 0.45)',
                  border: '1px solid rgba(193, 141, 180, 0.45)',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <WifiOff className="h-4 w-4 shrink-0" style={{ color: 'var(--dinovo-navy)' }} />
                  <div>
                    <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      Offline Mode — Viewing Saved Menu
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Last updated: 10 December, 4:30 PM (Sample Sync Timestamp)
                    </p>
                  </div>
                </div>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                  style={{ backgroundColor: 'var(--dinovo-navy)', color: '#FFFFFF' }}
                >
                  Cached
                </span>
              </div>

              <div className="rounded-2xl p-4 space-y-2.5" style={{ border: '1px solid var(--dinovo-border)' }}>
                <p className="text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--dinovo-navy)' }}>
                  <Check className="h-4 w-4" style={{ color: 'var(--dinovo-mauve)' }} />
                  Previously loaded categories, prices, and descriptions stay readable offline.
                </p>
                <p className="text-xs flex items-center gap-2" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  <Check className="h-4 w-4" style={{ color: 'var(--dinovo-mauve)' }} />
                  First-time QR scans always require internet; manual waiter ordering works anytime.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
