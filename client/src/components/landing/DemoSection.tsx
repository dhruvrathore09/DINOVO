import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  LayoutDashboard,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Utensils,
} from 'lucide-react';

type DemoMode = 'ONLINE' | 'MANUAL';
type OwnerView = 'overview' | 'menu' | 'tables';
type MobilePane = 'owner' | 'guest';
type DemoOrderStatus = 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED';

interface DemoDish {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
}

interface DemoCategory {
  id: string;
  name: string;
}

interface DemoOrder {
  id: string;
  ref: string;
  tableName: string;
  total: number;
  status: DemoOrderStatus;
  summary: string;
  timeLabel: string;
}

interface DemoWaiterCall {
  id: string;
  tableName: string;
  note: string;
  status: 'PENDING' | 'RESOLVED';
  timeLabel: string;
}

const INITIAL_CATEGORIES: DemoCategory[] = [
  { id: 'starters', name: 'Starters' },
  { id: 'mains', name: 'Main Course' },
  { id: 'drinks', name: 'Drinks' },
];

const INITIAL_DISHES: DemoDish[] = [
  {
    id: 'd1',
    categoryId: 'starters',
    name: 'Paneer Tikka',
    description: 'Char-grilled cottage cheese & mint chutney',
    price: 260,
    isVeg: true,
    isAvailable: true,
  },
  {
    id: 'd2',
    categoryId: 'mains',
    name: 'Dal Makhani',
    description: 'Slow-simmered black lentils finished with cream',
    price: 290,
    isVeg: true,
    isAvailable: true,
  },
  {
    id: 'd3',
    categoryId: 'mains',
    name: 'Butter Chicken',
    description: 'Rich tomato-cashew gravy with tandoori chicken',
    price: 350,
    isVeg: false,
    isAvailable: true,
  },
  {
    id: 'd4',
    categoryId: 'drinks',
    name: 'Masala Chai',
    description: 'Freshly brewed spiced Assam tea',
    price: 80,
    isVeg: true,
    isAvailable: true,
  },
];

const DEMO_TABLES = [
  { id: 't1', name: 'Table 01', seats: 2 },
  { id: 't4', name: 'Table 04', seats: 4 },
  { id: 't7', name: 'Patio 02', seats: 6 },
];

const INITIAL_ORDERS: DemoOrder[] = [
  {
    id: 'o1',
    ref: 'DNV-104A',
    tableName: 'Table 01',
    total: 370,
    status: 'PREPARING',
    summary: '1 × Dal Makhani, 1 × Masala Chai',
    timeLabel: 'Just now',
  },
];

export function DemoSection() {
  const [mode, setMode] = useState<DemoMode>('ONLINE');
  const [ownerView, setOwnerView] = useState<OwnerView>('overview');
  const [mobilePane, setMobilePane] = useState<MobilePane>('owner');

  const [dishes, setDishes] = useState<DemoDish[]>(INITIAL_DISHES);
  const [selectedTableId, setSelectedTableId] = useState<string>('t4');
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const [cart, setCart] = useState<Record<string, number>>({ d1: 1 });
  const [orders, setOrders] = useState<DemoOrder[]>(INITIAL_ORDERS);
  const [waiterCalls, setWaiterCalls] = useState<DemoWaiterCall[]>([]);
  const [lastPlacedRef, setLastPlacedRef] = useState<string | null>(null);
  const [waiterSentNotice, setWaiterSentNotice] = useState(false);

  // Quick-add dish form inside Owner Menu tab
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('');
  const [newDishCat, setNewDishCat] = useState('starters');

  const activeTable = DEMO_TABLES.find((t) => t.id === selectedTableId) ?? DEMO_TABLES[1];

  const todayDate = new Date();
  const todayWeekday = todayDate.toLocaleDateString('en-US', { weekday: 'long' });
  const todayDayMonth = todayDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

  const todayRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );

  const visibleGuestCategories = useMemo(() => {
    return INITIAL_CATEGORIES.filter(
      (cat) => selectedCategory === 'ALL' || cat.id === selectedCategory
    )
      .map((cat) => ({
        ...cat,
        items: dishes.filter((d) => d.categoryId === cat.id && (!vegOnly || d.isVeg)),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [dishes, selectedCategory, vegOnly]);

  const cartSummary = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    const parts: string[] = [];
    for (const dish of dishes) {
      const qty = cart[dish.id] || 0;
      if (qty > 0 && dish.isAvailable) {
        count += qty;
        subtotal += dish.price * qty;
        parts.push(`${qty} × ${dish.name}`);
      }
    }
    return { count, subtotal, parts };
  }, [cart, dishes]);

  const adjustCart = (dishId: string, delta: number) => {
    setLastPlacedRef(null);
    setCart((prev) => {
      const next = Math.max(0, (prev[dishId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      }
      return { ...prev, [dishId]: next };
    });
  };

  const toggleDishAvailability = (dishId: string) => {
    setDishes((prev) =>
      prev.map((d) => (d.id === dishId ? { ...d, isAvailable: !d.isAvailable } : d))
    );
  };

  const handleQuickAddDish = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newDishName.trim();
    const parsedPrice = Number(newDishPrice);
    if (!trimmed || Number.isNaN(parsedPrice) || parsedPrice <= 0) return;

    const created: DemoDish = {
      id: `custom-${Date.now()}`,
      categoryId: newDishCat,
      name: trimmed,
      description: 'Added live from Owner Menu',
      price: parsedPrice,
      isVeg: true,
      isAvailable: true,
    };
    setDishes((prev) => [created, ...prev]);
    setNewDishName('');
    setNewDishPrice('');
  };

  const handlePlaceSampleOrder = () => {
    if (cartSummary.count === 0) return;
    const ref = `DNV-${Math.floor(200 + Math.random() * 790)}`;
    const newOrder: DemoOrder = {
      id: `ord-${Date.now()}`,
      ref,
      tableName: activeTable.name,
      total: cartSummary.subtotal,
      status: 'CONFIRMED',
      summary: cartSummary.parts.join(', '),
      timeLabel: 'Just now',
    };
    setOrders((prev) => [newOrder, ...prev]);
    setCart({});
    setLastPlacedRef(ref);
    setOwnerView('overview');
  };

  const handleCallWaiter = () => {
    const call: DemoWaiterCall = {
      id: `wc-${Date.now()}`,
      tableName: activeTable.name,
      note: 'Guest requested waiter assistance',
      status: 'PENDING',
      timeLabel: 'Just now',
    };
    setWaiterCalls((prev) => [call, ...prev]);
    setWaiterSentNotice(true);
    setOwnerView('overview');
    setTimeout(() => setWaiterSentNotice(false), 3000);
  };

  const resetSandbox = () => {
    setMode('ONLINE');
    setOwnerView('overview');
    setDishes(INITIAL_DISHES);
    setSelectedTableId('t4');
    setVegOnly(false);
    setSelectedCategory('ALL');
    setCart({ d1: 1 });
    setOrders(INITIAL_ORDERS);
    setWaiterCalls([]);
    setLastPlacedRef(null);
    setWaiterSentNotice(false);
  };

  const pendingCalls = waiterCalls.filter((c) => c.status === 'PENDING');

  return (
    <section
      id="product-demo"
      className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8"
      style={{ backgroundColor: '#F7F2E0' }}
    >
      <div className="max-w-[1320px] mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            Try the Owner Dashboard &amp;{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Watch the Guest QR Sync Live.
            </span>
          </h2>
          <p className="text-sm sm:text-base" style={{ color: '#707B6D' }}>
            Switch ordering modes, add dishes, mark items unavailable, or place a sample order from
            the phone to see both sides update in real time.
          </p>
        </div>

        {/* Top Control Bar */}
        <div
          className="mt-9 rounded-3xl p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          style={{
            backgroundColor: '#FBF8EC',
            border: '1px solid #DAC2B2',
          }}
        >
          {/* Mobile View Switcher (< 1024px) & Mode Helper on Desktop */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex lg:hidden gap-2">
              <button
                type="button"
                onClick={() => setMobilePane('owner')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: mobilePane === 'owner' ? '#3A3D3A' : '#F7F2E0',
                  color: mobilePane === 'owner' ? '#F7F2E0' : '#3A3D3A',
                  border: '1px solid #DAC2B2',
                }}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Owner Dashboard
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('guest')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: mobilePane === 'guest' ? '#3A3D3A' : '#F7F2E0',
                  color: mobilePane === 'guest' ? '#F7F2E0' : '#3A3D3A',
                  border: '1px solid #DAC2B2',
                }}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Guest QR Phone
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs font-medium" style={{ color: '#707B6D' }}>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: '#707B6D' }}
              />
              <span>
                Two-way sample sync active — actions on either screen update the other immediately.
              </span>
            </div>
          </div>

          {/* Mode Toggle + Reset */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-full p-1"
              style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
            >
              {(['MANUAL', 'ONLINE'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setMode(option);
                    setLastPlacedRef(null);
                  }}
                  className="min-h-[40px] px-4 rounded-full text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: mode === option ? '#BF897F' : 'transparent',
                    color: mode === option ? '#F7F2E0' : '#707B6D',
                  }}
                >
                  {option === 'MANUAL' ? 'Manual Waiter Mode' : 'Online Ordering Mode'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetSandbox}
              title="Reset demo state"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: '#F7F2E0',
                color: '#3A3D3A',
                border: '1px solid #DAC2B2',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Live Side-by-Side Device Mockups (Natural 16:10 MacBook + 9:16 iPhone) */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
          {/* LEFT: MacBook Frame Housing Owner Dashboard */}
          <div
            className={`lg:col-span-8 flex justify-center ${
              mobilePane === 'owner' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="w-full max-w-[730px]">
              {/* MacBook Lid (Slim Bezel + Top Notch + Bottom Chin) */}
              <div className="mx-auto w-[95%]">
                <div
                  className="relative rounded-t-[20px] p-[7px] pb-[12px] shadow-2xl"
                  style={{
                    backgroundColor: '#1E201E',
                    boxShadow:
                      '0 26px 50px -18px rgba(58, 61, 58, 0.42), inset 0 1px 0 rgba(255,255,255,0.14)',
                  }}
                >
                  {/* Centered MacBook Webcam Notch */}
                  <div
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[7px] z-20 h-[11px] w-16 rounded-b-[7px] flex items-center justify-center"
                    style={{ backgroundColor: '#1E201E' }}
                    aria-hidden="true"
                  >
                    <span className="h-1 w-1 rounded-full bg-[#4A4E4A]" />
                  </div>

                  {/* Laptop Screen (Fixed compact 16:10 height across all tabs) */}
                  <div
                    data-demo-laptop-screen="true"
                    className="rounded-t-[13px] rounded-b-[4px] overflow-hidden flex flex-col min-h-[430px] lg:h-[455px]"
                    style={{ backgroundColor: '#F7F2E0' }}
                  >
                  {/* Simulated Browser Chrome + Owner Nav Tabs */}
                  <div
                    className="shrink-0 px-4 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3"
                    style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-logo text-lg tracking-wider">DINOVO</span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: 'rgba(218, 194, 178, 0.2)', color: '#F7F2E0' }}
                      >
                        Saffron Courtyard · Owner
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Owner demo views">
                      {[
                        { id: 'overview' as const, label: 'Dashboard', icon: LayoutDashboard },
                        { id: 'menu' as const, label: 'Menu & Categories', icon: BookOpen },
                        { id: 'tables' as const, label: 'Tables & QR', icon: QrCode },
                      ].map((nav) => {
                        const Icon = nav.icon;
                        const active = ownerView === nav.id;
                        return (
                          <button
                            key={nav.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setOwnerView(nav.id)}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: active ? '#F7F2E0' : 'rgba(255,255,255,0.08)',
                              color: active ? '#3A3D3A' : '#DAC2B2',
                            }}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {nav.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 min-h-0 flex flex-col justify-between gap-4">
                    <div className="no-scrollbar flex-1 min-h-0 overflow-y-auto space-y-4">
              {ownerView === 'overview' && (
                <>
                  {/* 4 KPI Boxes matching real DashboardOverviewPage */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div
                      className="rounded-xl p-3.5 flex flex-col justify-between"
                      style={{
                        background:
                          'linear-gradient(135deg, #FBF8EC 0%, rgba(218, 194, 178, 0.34) 100%)',
                        border: '1px solid #C8AC99',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#707B6D]">
                          Today&apos;s Date
                        </span>
                        <CalendarDays className="h-3 w-3 shrink-0" style={{ color: '#BF897F' }} />
                      </div>
                      <div className="mt-2">
                        <p className="font-fraunces text-lg font-bold text-[#3A3D3A] leading-tight">
                          {todayDayMonth}
                        </p>
                        <p className="text-[11px] font-medium text-[#707B6D]">{todayWeekday}</p>
                      </div>
                    </div>

                    <div
                      className="rounded-xl bg-[#FBF8EC] p-3.5 flex flex-col justify-between"
                      style={{ border: '1px solid #DAC2B2' }}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#707B6D]">
                        Active Tables
                      </p>
                      <p className="mt-2 text-xl font-bold text-[#3A3D3A]">
                        {DEMO_TABLES.length}
                      </p>
                    </div>

                    <div
                      className="rounded-xl bg-[#FBF8EC] p-3.5 flex flex-col justify-between"
                      style={{ border: '1px solid #DAC2B2' }}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#707B6D]">
                        Today&apos;s Revenue
                      </p>
                      <p
                        className={`mt-2 font-bold text-[#3A3D3A] ${
                          mode === 'ONLINE' ? 'text-xl' : 'text-xs'
                        }`}
                      >
                        {mode === 'ONLINE' ? `₹${todayRevenue}` : 'Manual Mode'}
                      </p>
                    </div>

                    <div
                      className="rounded-xl bg-[#FBF8EC] p-3.5 flex flex-col justify-between"
                      style={{ border: '1px solid #DAC2B2' }}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#707B6D]">
                        Today&apos;s Orders
                      </p>
                      <p
                        className={`mt-2 font-bold text-[#3A3D3A] ${
                          mode === 'ONLINE' ? 'text-xl' : 'text-xs'
                        }`}
                      >
                        {mode === 'ONLINE' ? orders.length : 'Waiter Assisted'}
                      </p>
                    </div>
                  </div>

                  {/* Live Queue matching Mode */}
                  {mode === 'MANUAL' ? (
                    <div
                      className="rounded-2xl bg-[#FBF8EC] p-4 space-y-3"
                      style={{ border: '1px solid #DAC2B2' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold flex items-center gap-1.5 text-[#3A3D3A]">
                          <BellRing className="h-3.5 w-3.5" style={{ color: '#BF897F' }} />
                          Waiter Requests ({pendingCalls.length} active)
                        </h3>
                        <span className="text-[11px] text-[#707B6D]">
                          Try tapping &ldquo;Call Waiter&rdquo; on the phone →
                        </span>
                      </div>

                      {waiterCalls.length === 0 ? (
                        <p className="text-xs py-3 text-[#707B6D]">
                          No waiter requests yet. In Manual Mode, guests browse the menu and tap
                          Call Waiter when ready to order.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {waiterCalls.slice(0, 3).map((call) => (
                            <div
                              key={call.id}
                              className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                              style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
                            >
                              <div>
                                <p className="text-xs font-bold text-[#3A3D3A]">
                                  {call.tableName} ·{' '}
                                  <span className="font-normal text-[#707B6D]">{call.status}</span>
                                </p>
                                <p className="text-[11px] text-[#707B6D]">{call.note}</p>
                              </div>
                              {call.status === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWaiterCalls((prev) =>
                                      prev.map((c) =>
                                        c.id === call.id ? { ...c, status: 'RESOLVED' } : c
                                      )
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer"
                                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                                >
                                  <Check className="h-3 w-3" />
                                  Resolve
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      className="rounded-2xl bg-[#FBF8EC] p-4 space-y-3"
                      style={{ border: '1px solid #DAC2B2' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-[#3A3D3A]">
                          Today&apos;s Digital Orders ({orders.length})
                        </h3>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'rgba(112, 123, 109, 0.16)',
                            color: '#707B6D',
                          }}
                        >
                          Resets daily · Place order on phone →
                        </span>
                      </div>

                      <div className="space-y-2">
                        {orders.slice(0, 3).map((ord) => (
                          <div
                            key={ord.id}
                            className="rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#3A3D3A]">
                                {ord.ref} · {ord.tableName} · ₹{ord.total}
                              </p>
                              <p className="text-[11px] text-[#707B6D] truncate">{ord.summary}</p>
                            </div>
                            <select
                              aria-label={`Order status for ${ord.ref}`}
                              value={ord.status}
                              onChange={(e) => {
                                const next = e.target.value as DemoOrderStatus;
                                setOrders((prev) =>
                                  prev.map((o) => (o.id === ord.id ? { ...o, status: next } : o))
                                );
                              }}
                              className="rounded-lg bg-[#FBF8EC] px-2.5 py-1 text-[11px] font-semibold self-start sm:self-auto"
                              style={{ border: '1px solid #C8AC99', color: '#3A3D3A' }}
                            >
                              <option value="CONFIRMED">CONFIRMED</option>
                              <option value="PREPARING">PREPARING</option>
                              <option value="READY">READY</option>
                              <option value="COMPLETED">COMPLETED</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {ownerView === 'menu' && (
                <div className="space-y-3">
                  {/* Inline Quick Add Dish */}
                  <form
                    onSubmit={handleQuickAddDish}
                    className="rounded-2xl bg-[#FBF8EC] p-3 space-y-2"
                    style={{ border: '1px solid #DAC2B2' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#3A3D3A]">
                        Quick Add Dish (Updates Guest QR Immediately)
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <select
                        value={newDishCat}
                        onChange={(e) => setNewDishCat(e.target.value)}
                        aria-label="New dish category"
                        className="sm:col-span-3 rounded-xl bg-[#F7F2E0] px-3 py-2 text-xs font-medium"
                        style={{ border: '1px solid #C8AC99', color: '#3A3D3A' }}
                      >
                        {INITIAL_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newDishName}
                        onChange={(e) => setNewDishName(e.target.value)}
                        placeholder="Dish name (e.g. Garlic Naan)"
                        className="sm:col-span-4 rounded-xl bg-[#F7F2E0] px-3 py-2 text-xs"
                        style={{ border: '1px solid #C8AC99', color: '#3A3D3A' }}
                      />
                      <input
                        type="number"
                        min={1}
                        value={newDishPrice}
                        onChange={(e) => setNewDishPrice(e.target.value)}
                        placeholder="Price ₹"
                        className="sm:col-span-2 rounded-xl bg-[#F7F2E0] px-3 py-2 text-xs"
                        style={{ border: '1px solid #C8AC99', color: '#3A3D3A' }}
                      />
                      <button
                        type="submit"
                        className="sm:col-span-3 inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Dish
                      </button>
                    </div>
                  </form>

                  {/* Category-grouped instant availability toggles */}
                  <div
                    className="rounded-2xl bg-[#FBF8EC] overflow-hidden divide-y"
                    style={{ border: '1px solid #DAC2B2' }}
                  >
                    {dishes.map((dish) => (
                      <div
                        key={dish.id}
                        className="px-3.5 py-2 flex items-center justify-between gap-3"
                        style={{ borderColor: 'rgba(218, 194, 178, 0.6)' }}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#3A3D3A] truncate">
                            {dish.name}{' '}
                            <span className="font-normal text-[#707B6D]">· ₹{dish.price}</span>
                          </p>
                          <p className="text-[11px] text-[#707B6D] truncate">
                            {INITIAL_CATEGORIES.find((c) => c.id === dish.categoryId)?.name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleDishAvailability(dish.id)}
                          className="shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer"
                          style={{
                            backgroundColor: dish.isAvailable
                              ? 'rgba(112, 123, 109, 0.18)'
                              : 'rgba(191, 137, 127, 0.25)',
                            color: '#3A3D3A',
                          }}
                        >
                          {dish.isAvailable ? 'Available' : 'Sold Out'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {ownerView === 'tables' && (
                <div className="space-y-3">
                  <div
                    className="rounded-2xl bg-[#FBF8EC] p-4"
                    style={{ border: '1px solid #DAC2B2' }}
                  >
                    <p className="text-xs font-bold text-[#3A3D3A]">
                      Select a Table QR to Test Guest Detection
                    </p>
                    <p className="text-[11px] mt-1 text-[#707B6D]">
                      Every table gets a unique signed QR token. Click a table below to switch the
                      live Guest Phone preview.
                    </p>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {DEMO_TABLES.map((tbl) => {
                        const isSelected = tbl.id === selectedTableId;
                        return (
                          <button
                            key={tbl.id}
                            type="button"
                            onClick={() => setSelectedTableId(tbl.id)}
                            className="rounded-xl p-3.5 text-left cursor-pointer"
                            style={{
                              backgroundColor: isSelected
                                ? 'rgba(191, 137, 127, 0.2)'
                                : '#F7F2E0',
                              border: isSelected ? '1.5px solid #3A3D3A' : '1px solid #DAC2B2',
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <QrCode className="h-4 w-4 text-[#3A3D3A]" />
                              <span className="text-[10px] font-semibold text-[#707B6D]">
                                {tbl.seats} seats
                              </span>
                            </div>
                            <p className="mt-2 text-xs font-bold text-[#3A3D3A]">{tbl.name}</p>
                            <p className="text-[10px] text-[#707B6D]">
                              {isSelected ? 'Previewing on phone' : 'Click to preview'}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
                    </div>

              {/* Helpful Bottom CTA inside Owner Sandbox */}
              <div
                className="shrink-0 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                style={{
                  backgroundColor: 'rgba(218, 194, 178, 0.28)',
                  border: '1px solid #DAC2B2',
                }}
              >
                <p className="text-xs text-[#3A3D3A]">
                  Ready to set up your real menu, tables, and printable QR cards?
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                >
                  Create Free Account
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            </div>
            </div>
          </div>

          {/* Sleek Brushed Metallic Laptop Base with Thumb Groove & Feet */}
          <div className="w-full" aria-hidden="true">
            <div
              className="relative h-[13px] rounded-b-[10px] flex justify-center"
              style={{
                background:
                  'linear-gradient(180deg, #DBD6CA 0%, #BEB8AB 60%, #989286 100%)',
                boxShadow: '0 10px 20px -10px rgba(58, 61, 58, 0.35)',
              }}
            >
              <div
                className="h-[5px] w-16 rounded-b-md"
                style={{ backgroundColor: '#A29C90' }}
              />
            </div>
            <div className="px-6 flex justify-between">
              <span className="h-[3px] w-8 rounded-b-sm bg-[#2D2F2D]" />
              <span className="h-[3px] w-8 rounded-b-sm bg-[#2D2F2D]" />
            </div>
          </div>
          </div>
        </div>

          {/* RIGHT: Sleek Thin-Bezel 9:16 iPhone Frame with Dynamic Island */}
          <div
            className={`lg:col-span-4 flex flex-col items-center ${
              mobilePane === 'guest' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="relative w-full max-w-[310px]">
              {/* Left Side Volume Buttons */}
              <span
                className="absolute -left-[2.5px] top-[76px] w-[2.5px] h-6 rounded-l-sm bg-[#464946]"
                aria-hidden="true"
              />
              <span
                className="absolute -left-[2.5px] top-[110px] w-[2.5px] h-10 rounded-l-sm bg-[#464946]"
                aria-hidden="true"
              />
              {/* Right Side Power Button */}
              <span
                className="absolute -right-[2.5px] top-[96px] w-[2.5px] h-12 rounded-r-sm bg-[#464946]"
                aria-hidden="true"
              />

              {/* Outer Ultra-Thin Bezel */}
              <div
                className="rounded-[2.6rem] p-[6px] shadow-2xl"
                style={{
                  backgroundColor: '#1E201E',
                  boxShadow:
                    '0 28px 48px -18px rgba(58, 61, 58, 0.45), inset 0 1px 1px rgba(255,255,255,0.2)',
                }}
              >
                {/* Phone Screen (Clean 9:16 ratio) */}
                <div
                  className="relative rounded-[2.2rem] overflow-hidden flex flex-col"
                  style={{ backgroundColor: '#F7F2E0', minHeight: '535px' }}
                >
                  {/* Dynamic Island Pill */}
                  <div
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-2.5 z-20 h-[13px] w-[66px] rounded-full flex items-center justify-end pr-2"
                    style={{ backgroundColor: '#181A18' }}
                    aria-hidden="true"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#3A3D3A]" />
                  </div>

                  {/* Restaurant Banner matching real CustomerMenuPage */}
                  <div className="px-4 pt-8 pb-3.5" style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}>
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span
                        className="rounded-full px-2.5 py-0.5 font-semibold"
                        style={{ backgroundColor: 'rgba(191, 137, 127, 0.28)', color: '#F7F2E0' }}
                      >
                        {activeTable.name} detected
                      </span>
                      <span className="text-[#DAC2B2]">
                        {mode === 'ONLINE' ? 'Online Mode' : 'Manual Mode'}
                      </span>
                    </div>
                    <h3 className="font-fraunces text-lg font-semibold mt-2">Saffron Courtyard</h3>
                  </div>

                {/* Filters */}
                <div className="px-3.5 pt-2.5 pb-1.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('ALL')}
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer shrink-0"
                        style={{
                          backgroundColor: selectedCategory === 'ALL' ? '#3A3D3A' : '#FBF8EC',
                          color: selectedCategory === 'ALL' ? '#F7F2E0' : '#707B6D',
                          border: '1px solid #DAC2B2',
                        }}
                      >
                        All
                      </button>
                      {INITIAL_CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCategory(c.id)}
                          className="rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer shrink-0"
                          style={{
                            backgroundColor: selectedCategory === c.id ? '#3A3D3A' : '#FBF8EC',
                            color: selectedCategory === c.id ? '#F7F2E0' : '#707B6D',
                            border: '1px solid #DAC2B2',
                          }}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setVegOnly((v) => !v)}
                      className="rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer shrink-0"
                      style={{
                        backgroundColor: vegOnly ? '#707B6D' : '#FBF8EC',
                        color: vegOnly ? '#F7F2E0' : '#3A3D3A',
                        border: '1px solid #DAC2B2',
                      }}
                    >
                      Veg
                    </button>
                  </div>
                </div>

                {/* Guest Menu List (clean divided rows matching CustomerMenuPage) */}
                <div className="no-scrollbar px-3.5 pb-2.5 flex-1 space-y-2.5 overflow-y-auto max-h-[370px]">
                  {lastPlacedRef && (
                    <div
                      className="rounded-xl px-3 py-2.5 text-xs"
                      style={{
                        backgroundColor: 'rgba(112, 123, 109, 0.16)',
                        border: '1px solid #707B6D',
                        color: '#3A3D3A',
                      }}
                    >
                      <strong>Order Confirmed · {lastPlacedRef}</strong>
                      <p className="text-[11px] text-[#707B6D] mt-0.5">
                        Sent live to the Owner Dashboard on the left!
                      </p>
                    </div>
                  )}

                  {waiterSentNotice && (
                    <div
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'rgba(191, 137, 127, 0.22)',
                        border: '1px solid #BF897F',
                        color: '#3A3D3A',
                      }}
                    >
                      Waiter notified for {activeTable.name}!
                    </div>
                  )}

                  {visibleGuestCategories.map((cat) => (
                    <div key={cat.id} className="space-y-1.5">
                      <p className="font-fraunces text-xs font-semibold text-[#3A3D3A] px-0.5">
                        {cat.name}
                      </p>
                      <div
                        className="rounded-2xl bg-[#FBF8EC] overflow-hidden divide-y"
                        style={{ border: '1px solid #DAC2B2' }}
                      >
                        {cat.items.map((item) => {
                          const qty = cart[item.id] || 0;
                          return (
                            <div
                              key={item.id}
                              className={`px-3 py-2.5 flex items-center justify-between gap-2.5 ${
                                !item.isAvailable ? 'opacity-50' : ''
                              }`}
                              style={{ borderColor: 'rgba(218, 194, 178, 0.65)' }}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="h-3 w-3 rounded-sm border flex items-center justify-center shrink-0"
                                    style={{ borderColor: item.isVeg ? '#707B6D' : '#BF897F' }}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{
                                        backgroundColor: item.isVeg ? '#707B6D' : '#BF897F',
                                      }}
                                    />
                                  </span>
                                  <span className="text-xs font-semibold text-[#3A3D3A] truncate">
                                    {item.name}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#707B6D] mt-0.5 truncate">
                                  ₹{item.price.toFixed(2)} · {item.description}
                                  {!item.isAvailable ? ' · Sold Out' : ''}
                                </p>
                              </div>

                              {mode === 'ONLINE' && item.isAvailable && (
                                <div className="shrink-0">
                                  {qty === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => adjustCart(item.id, 1)}
                                      className="rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer"
                                      style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                                    >
                                      Add
                                    </button>
                                  ) : (
                                    <div
                                      className="inline-flex items-center gap-1.5 rounded-full px-2 py-1"
                                      style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => adjustCart(item.id, -1)}
                                        aria-label={`Decrease demo ${item.name}`}
                                        className="cursor-pointer p-0.5"
                                      >
                                        <Minus className="h-2.5 w-2.5" />
                                      </button>
                                      <span className="text-[11px] font-bold">{qty}</span>
                                      <button
                                        type="button"
                                        onClick={() => adjustCart(item.id, 1)}
                                        aria-label={`Increase demo ${item.name}`}
                                        className="cursor-pointer p-0.5"
                                      >
                                        <Plus className="h-2.5 w-2.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom Phone Action Bar */}
                <div className="p-3 pt-1">
                  {mode === 'MANUAL' ? (
                    <button
                      type="button"
                      onClick={handleCallWaiter}
                      className="w-full min-h-[42px] rounded-full px-4 py-2 flex items-center justify-between text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Utensils className="h-3.5 w-3.5" style={{ color: '#BF897F' }} />
                        Order with your waiter
                      </span>
                      <span
                        className="rounded-full px-2.5 py-1 text-[11px]"
                        style={{ backgroundColor: '#BF897F', color: '#F7F2E0' }}
                      >
                        Call Waiter
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={cartSummary.count === 0}
                      onClick={handlePlaceSampleOrder}
                      className="w-full min-h-[42px] rounded-full px-4 py-2 flex items-center justify-between text-xs font-semibold cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ShoppingBag className="h-3.5 w-3.5" style={{ color: '#BF897F' }} />
                        {cartSummary.count > 0
                          ? `${cartSummary.count} item(s) · ₹${cartSummary.subtotal}`
                          : 'Add dishes to order'}
                      </span>
                      <span
                        className="rounded-full px-3 py-1 text-[11px]"
                        style={{ backgroundColor: '#BF897F', color: '#F7F2E0' }}
                      >
                        Place Order
                      </span>
                    </button>
                  )}
                </div>
              </div>
              </div>
              <div
                className="mx-auto mt-2 w-[78%] h-2.5 rounded-full blur-sm"
                style={{ backgroundColor: 'rgba(58, 61, 58, 0.24)' }}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
