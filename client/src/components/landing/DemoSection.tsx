import { useMemo, useState } from 'react';
import {
  BellRing,
  LayoutDashboard,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DEMO_MENU_ITEMS } from '../../data/landingData';
import { DishThumbnail } from './DishThumbnail';

type DemoView = 'customer' | 'owner';
type DemoMode = 'MANUAL' | 'ONLINE';

const CATEGORIES = ['All', 'Starters', 'Main Course', 'Indian Breads', 'Beverages'] as const;

export function DemoSection() {
  const [view, setView] = useState<DemoView>('customer');
  const [orderingMode, setOrderingMode] = useState<DemoMode>('MANUAL');
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [unavailableIds, setUnavailableIds] = useState<Record<string, boolean>>({});
  const [cart, setCart] = useState<Record<string, number>>({});
  const [demoNotice, setDemoNotice] = useState<string>('');

  const filteredItems = useMemo(() => {
    return DEMO_MENU_ITEMS.filter(
      (item) => selectedCategory === 'All' || item.category === selectedCategory
    );
  }, [selectedCategory]);

  const cartSummary = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0 || unavailableIds[id]) continue;
      const item = DEMO_MENU_ITEMS.find((m) => m.id === id);
      if (item) {
        count += qty;
        total += item.price * qty;
      }
    }
    return { count, total };
  }, [cart, unavailableIds]);

  const adjustCart = (id: string, delta: number) => {
    setDemoNotice('');
    setCart((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) + delta),
    }));
  };

  const toggleAvailability = (id: string) => {
    setUnavailableIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="demo"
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
              backgroundColor: 'var(--dinovo-navy)',
              color: 'var(--dinovo-powder-blue)',
            }}
          >
            Interactive Product Demo
          </span>
          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Experience Dinovo Before You Get Started.
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Try a sample restaurant digital menu and owner preview using demonstration data. No
            real orders, accounts, or database records are created.
          </p>
        </div>

        {/* Interactive Controls Bar */}
        <div
          className="mt-10 rounded-2xl bg-white p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setView('customer')}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor:
                  view === 'customer' ? 'var(--dinovo-navy)' : 'var(--dinovo-surface)',
                color: view === 'customer' ? '#FFFFFF' : 'var(--dinovo-slate-blue)',
              }}
            >
              <Smartphone className="h-4 w-4" />
              Customer Digital Menu
            </button>
            <button
              type="button"
              onClick={() => setView('owner')}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: view === 'owner' ? 'var(--dinovo-navy)' : 'var(--dinovo-surface)',
                color: view === 'owner' ? '#FFFFFF' : 'var(--dinovo-slate-blue)',
              }}
            >
              <LayoutDashboard className="h-4 w-4" />
              Owner Dashboard Preview
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex rounded-xl p-1"
              style={{ backgroundColor: 'var(--dinovo-surface)' }}
            >
              <button
                type="button"
                onClick={() => {
                  setOrderingMode('MANUAL');
                  setDemoNotice('');
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor:
                    orderingMode === 'MANUAL' ? 'var(--dinovo-powder-blue)' : 'transparent',
                  color: 'var(--dinovo-navy)',
                }}
              >
                Mode A: Manual Waiter
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderingMode('ONLINE');
                  setDemoNotice('');
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor:
                    orderingMode === 'ONLINE' ? 'var(--dinovo-powder-blue)' : 'transparent',
                  color: 'var(--dinovo-navy)',
                }}
              >
                Mode B: Online Ordering
              </button>
            </div>

            {view === 'customer' && (
              <button
                type="button"
                onClick={() => {
                  setSimulatedOffline((prev) => !prev);
                  setDemoNotice('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: simulatedOffline
                    ? 'rgba(226, 202, 216, 0.55)'
                    : 'var(--dinovo-surface)',
                  color: 'var(--dinovo-navy)',
                  border: '1px solid var(--dinovo-border)',
                }}
              >
                {simulatedOffline ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5" />
                    Offline Demo: ON
                  </>
                ) : (
                  <>
                    <Wifi className="h-3.5 w-3.5" />
                    Simulate Offline
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Demo Viewport */}
        <div className="mt-6">
          {view === 'customer' ? (
            <div
              className="rounded-3xl bg-white overflow-hidden shadow-sm"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              {/* Status Banner */}
              <div
                className="px-5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: simulatedOffline
                    ? 'rgba(226, 202, 216, 0.55)'
                    : 'rgba(135, 167, 208, 0.22)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {simulatedOffline ? (
                    <>
                      <WifiOff className="h-3.5 w-3.5" />
                      Offline Demo: Viewing previously cached sample menu.
                    </>
                  ) : (
                    <>
                      <Wifi className="h-3.5 w-3.5" />
                      Online Demo: Viewing sample restaurant menu.
                    </>
                  )}
                </span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Demonstration Data · Table 04 Scanned
                </span>
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      Saffron Courtyard (Sample Restaurant)
                    </h3>
                    <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      {orderingMode === 'MANUAL'
                        ? 'Mode A active — Browse menu and order directly with your waiter.'
                        : 'Mode B active — Add dishes to sample cart to preview online ordering.'}
                    </p>
                  </div>

                  {/* Category Chips */}
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor:
                            selectedCategory === category
                              ? 'var(--dinovo-navy)'
                              : 'var(--dinovo-surface)',
                          color:
                            selectedCategory === category
                              ? '#FFFFFF'
                              : 'var(--dinovo-slate-blue)',
                        }}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Menu Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredItems.map((item) => {
                    const isOut = Boolean(unavailableIds[item.id]);
                    const qty = cart[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl p-4 flex items-start justify-between gap-4 ${
                          isOut ? 'opacity-60' : ''
                        }`}
                        style={{
                          backgroundColor: 'var(--dinovo-surface)',
                          border: '1px solid var(--dinovo-border)',
                        }}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <DishThumbnail dishKey={item.id} alt={item.name} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{
                                  backgroundColor: item.isVeg
                                    ? 'var(--dinovo-slate-blue)'
                                    : 'var(--dinovo-mauve)',
                                }}
                                title={item.isVeg ? 'Veg' : 'Non-Veg'}
                              />
                              <span
                                className="text-[11px] font-medium"
                                style={{ color: 'var(--dinovo-slate-blue)' }}
                              >
                                {item.category}
                              </span>
                              {item.badge && (
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: 'rgba(226, 202, 216, 0.55)',
                                    color: 'var(--dinovo-navy)',
                                  }}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <h4
                              className="text-sm font-bold mt-1"
                              style={{ color: 'var(--dinovo-navy)' }}
                            >
                              {item.name}
                            </h4>
                            <p
                              className="text-xs mt-1 leading-relaxed"
                              style={{ color: 'var(--dinovo-slate-blue)' }}
                            >
                              {item.description}
                            </p>
                            <p
                              className="text-sm font-bold mt-2"
                              style={{ color: 'var(--dinovo-navy)' }}
                            >
                              ₹{item.price}
                              {isOut && (
                                <span className="ml-2 text-xs font-medium">(Marked Unavailable)</span>
                              )}
                            </p>
                          </div>
                        </div>

                        {orderingMode === 'ONLINE' && !isOut && (
                          <div className="shrink-0 self-end">
                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => adjustCart(item.id, 1)}
                                className="rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                                style={{
                                  backgroundColor: 'var(--dinovo-navy)',
                                  color: '#FFFFFF',
                                }}
                              >
                                Add
                              </button>
                            ) : (
                              <div
                                className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5"
                                style={{
                                  backgroundColor: 'var(--dinovo-navy)',
                                  color: '#FFFFFF',
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => adjustCart(item.id, -1)}
                                  className="cursor-pointer"
                                  aria-label={`Decrease ${item.name}`}
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="text-xs font-bold min-w-4 text-center">{qty}</span>
                                <button
                                  type="button"
                                  onClick={() => adjustCart(item.id, 1)}
                                  className="cursor-pointer"
                                  aria-label={`Increase ${item.name}`}
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Mode Action Preview */}
                <div
                  className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--dinovo-navy)',
                    color: '#FFFFFF',
                  }}
                >
                  {orderingMode === 'MANUAL' ? (
                    <>
                      <div className="text-xs sm:text-sm">
                        <p className="font-bold">
                          {simulatedOffline
                            ? 'Please call or ask your waiter to place your order.'
                            : 'Mode A: Ready to order with your waiter at Table 04.'}
                        </p>
                        {demoNotice && (
                          <p className="text-xs mt-1" style={{ color: 'var(--dinovo-soft-pink)' }}>
                            {demoNotice}
                          </p>
                        )}
                      </div>
                      {!simulatedOffline && (
                        <button
                          type="button"
                          onClick={() =>
                            setDemoNotice(
                              'Sample Waiter Alert shown (demonstration only — no live backend call).'
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                          style={{
                            backgroundColor: 'var(--dinovo-powder-blue)',
                            color: 'var(--dinovo-navy)',
                          }}
                        >
                          <BellRing className="h-3.5 w-3.5" />
                          Call Waiter (Demo)
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 text-xs sm:text-sm">
                        <ShoppingBag
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--dinovo-powder-blue)' }}
                        />
                        <div>
                          <p className="font-bold">
                            {cartSummary.count === 0
                              ? 'Add sample dishes to test Online Ordering cart'
                              : `Sample Cart: ${cartSummary.count} item(s) · ₹${cartSummary.total}`}
                          </p>
                          {demoNotice && (
                            <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-soft-pink)' }}>
                              {demoNotice}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={cartSummary.count === 0 || simulatedOffline}
                        onClick={() =>
                          setDemoNotice(
                            'Demonstration preview only — real orders are confirmed only after backend validation.'
                          )
                        }
                        className="rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                        style={{
                          backgroundColor: 'var(--dinovo-powder-blue)',
                          color: 'var(--dinovo-navy)',
                        }}
                      >
                        {simulatedOffline ? 'Reconnect to Order' : 'Preview Sample Checkout'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div
              className="rounded-3xl bg-white p-5 sm:p-8 shadow-sm space-y-5"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    Owner Dashboard Preview (Sample Restaurant)
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    Toggle item availability below and switch back to the Customer Digital Menu to
                    see changes immediately.
                  </p>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'rgba(226, 202, 216, 0.5)',
                    color: 'var(--dinovo-navy)',
                  }}
                >
                  Active Mode: {orderingMode === 'MANUAL' ? 'Mode A (Manual)' : 'Mode B (Online)'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {DEMO_MENU_ITEMS.map((item) => {
                  const isOut = Boolean(unavailableIds[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl p-4 flex items-center justify-between gap-3"
                      style={{
                        backgroundColor: 'var(--dinovo-surface)',
                        border: '1px solid var(--dinovo-border)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <DishThumbnail dishKey={item.id} alt={item.name} size="sm" />
                        <div className="min-w-0">
                          <p
                            className="text-sm font-bold truncate"
                            style={{ color: 'var(--dinovo-navy)' }}
                          >
                            {item.name}
                          </p>
                          <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                            {item.category} · ₹{item.price}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAvailability(item.id)}
                        className="rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
                        style={{
                          backgroundColor: isOut
                            ? 'rgba(226, 202, 216, 0.65)'
                            : 'rgba(135, 167, 208, 0.28)',
                          color: 'var(--dinovo-navy)',
                        }}
                      >
                        {isOut ? 'Unavailable' : 'Available'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
