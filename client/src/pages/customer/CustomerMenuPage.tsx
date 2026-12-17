import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  Gamepad2,
  Gift,
  Info,
  MapPin,
  Menu,
  MessageSquarePlus,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  Utensils,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { FunZoneModal } from '../../components/customer/FunZoneModal';
import { OrderConfirmedView } from '../../components/customer/OrderConfirmedView';
import {
  getCachedRestaurantMenu,
  saveCachedRestaurantMenu,
} from '../../lib/offlineMenuDb';
import { ApiError } from '../../services/api';
import {
  publicMenuService,
  type ConfirmedOrderResult,
  type CustomerLoyaltyPortal,
  type PublicMenuResponse,
  type PublicReviewRecord,
} from '../../services/publicMenuService';

const CATEGORY_PREVIEW_LIMIT = 8;

type EngagementModal = 'reviews' | 'loyalty' | 'fun' | 'about' | null;

export function CustomerMenuPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const tableToken = searchParams.get('table');

  const [data, setData] = useState<PublicMenuResponse | null>(null);
  const [isCachedView, setIsCachedView] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Guest Token (per restaurant)
  const guestStorageKey = slug ? `dinovo_guest_${slug}` : '';
  const [guestToken, setGuestToken] = useState<string | null>(() =>
    guestStorageKey ? localStorage.getItem(guestStorageKey) : null
  );

  // Top-right 4-item Hamburger Drawer & Modals
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<EngagementModal>(null);
  const [funInitialTab, setFunInitialTab] = useState<'game' | 'camera'>('game');

  // Reviews Modal State
  const [reviewsData, setReviewsData] = useState<{
    averageRating: number | null;
    totalReviews: number;
    reviews: PublicReviewRecord[];
  } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewError, setReviewError] = useState('');

  // Loyalty Modal State
  const [loyaltyPortal, setLoyaltyPortal] = useState<CustomerLoyaltyPortal | null>(null);
  const [recoverMobile, setRecoverMobile] = useState('');
  const [recoverName, setRecoverName] = useState('');
  const [loyaltyMessage, setLoyaltyMessage] = useState('');
  const [loyaltyError, setLoyaltyError] = useState('');

  // Mode A: Call Waiter
  const [callingWaiter, setCallingWaiter] = useState(false);
  const [waiterFeedback, setWaiterFeedback] = useState('');
  const [waiterError, setWaiterError] = useState('');

  // Mode B: Cart & Checkout
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'PAY_AT_COUNTER' | 'ONLINE'>(
    'PAY_AT_COUNTER'
  );
  const [orderNotes, setOrderNotes] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    couponCode: string;
    offerTitle: string;
    discountAmount: number;
    taxAmount: number;
    totalAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderResult | null>(null);

  const loadMenu = useCallback(
    async (isReconnect = false) => {
      if (!slug) return;
      if (isReconnect) {
        setSyncing(true);
      } else {
        setLoading(true);
      }

      try {
        const fresh = await publicMenuService.getMenu(slug, tableToken);
        const saved = await saveCachedRestaurantMenu(slug, fresh);
        setData(fresh);
        setIsCachedView(false);
        setLastSyncedAt(saved.lastSyncedAt);
        setError('');

        const availableIds = new Set(
          fresh.categories.flatMap((c) => c.items.filter((i) => i.isAvailable).map((i) => i.id))
        );
        setCart((prev) => {
          const next: Record<string, number> = {};
          for (const [id, qty] of Object.entries(prev)) {
            if (qty > 0 && availableIds.has(id)) next[id] = qty;
          }
          return next;
        });
      } catch (err) {
        const cached = await getCachedRestaurantMenu(slug);
        if (cached) {
          setData(cached.data);
          setIsCachedView(true);
          setLastSyncedAt(cached.lastSyncedAt);
          setError('');
        } else if (!navigator.onLine) {
          setError('An internet connection is required to load this menu for the first time.');
        } else {
          setError(err instanceof ApiError ? err.message : 'Unable to load menu.');
        }
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [slug, tableToken]
  );

  useEffect(() => {
    void loadMenu(false);
  }, [loadMenu]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void loadMenu(true);
    };
    const onOffline = () => {
      setIsOnline(false);
      setIsCachedView(true);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadMenu]);

  const openReviewsModal = async () => {
    setActiveModal('reviews');
    setDrawerOpen(false);
    setReviewMessage('');
    setReviewError('');
    if (!slug || !isOnline) return;
    try {
      const res = await publicMenuService.getReviews(slug);
      setReviewsData(res);
    } catch {
      // handled gracefully
    }
  };

  const loadLoyalty = async (overrideToken?: string) => {
    if (!slug || !isOnline) return;
    const tokenToUse = overrideToken ?? guestToken;
    const portal = await publicMenuService.getLoyaltyPortal(slug, tokenToUse);
    setLoyaltyPortal(portal);
    setGuestToken(portal.customer.guestToken);
    if (guestStorageKey) {
      localStorage.setItem(guestStorageKey, portal.customer.guestToken);
    }
  };

  const openLoyaltyModal = async () => {
    setActiveModal('loyalty');
    setDrawerOpen(false);
    setLoyaltyMessage('');
    setLoyaltyError('');
    if (!isOnline) return;
    try {
      await loadLoyalty();
    } catch (err) {
      setLoyaltyError(err instanceof ApiError ? err.message : 'Unable to load loyalty status.');
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug || !isOnline) return;
    setReviewError('');
    setReviewMessage('');
    try {
      const res = await publicMenuService.submitReview(slug, {
        guestToken,
        reviewerName: reviewerName.trim() || 'Guest',
        rating: reviewRating,
        comment: reviewComment.trim() || null,
      });
      setReviewComment('');
      setReviewMessage(res.message);
      const updated = await publicMenuService.getReviews(slug);
      setReviewsData(updated);
      void loadMenu(true);
    } catch (err) {
      setReviewError(err instanceof ApiError ? err.message : 'Unable to submit review.');
    }
  };

  const handleRecoverLoyalty = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug || !isOnline) return;
    setLoyaltyError('');
    setLoyaltyMessage('');
    try {
      const res = await publicMenuService.recoverLoyalty(slug, {
        guestToken: guestToken || undefined,
        mobile: recoverMobile,
        name: recoverName.trim() || undefined,
      });
      setLoyaltyMessage(res.message);
      setRecoverMobile('');
      await loadLoyalty(res.guestToken);
    } catch (err) {
      setLoyaltyError(
        err instanceof ApiError ? err.details?.[0]?.message || err.message : 'Recovery failed.'
      );
    }
  };

  const handleRedeemMilestone = async (milestoneId: string) => {
    if (!slug || !guestToken || !isOnline) return;
    setLoyaltyError('');
    setLoyaltyMessage('');
    try {
      const res = await publicMenuService.redeemLoyalty(slug, { guestToken, milestoneId });
      setLoyaltyMessage(res.message);
      await loadLoyalty();
    } catch (err) {
      setLoyaltyError(err instanceof ApiError ? err.message : 'Unable to redeem reward.');
    }
  };

  const allItems = useMemo(() => {
    if (!data) return [];
    return data.categories.flatMap((c) => c.items);
  }, [data]);

  const filteredCategories = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.categories
      .filter((cat) => selectedCategory === 'ALL' || cat.id === selectedCategory)
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          if (vegOnly && !item.isVeg) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            (item.description && item.description.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [data, selectedCategory, search, vegOnly]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = allItems.find((i) => i.id === id);
        return item ? { item, qty } : null;
      })
      .filter((entry): entry is { item: (typeof allItems)[number]; qty: number } => Boolean(entry));
  }, [cart, allItems]);

  const cartSummary = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const { item, qty } of cartItems) {
      if (item.isAvailable) {
        count += qty;
        total += item.price * qty;
      }
    }
    return { count, total };
  }, [cartItems]);

  const adjustCart = (id: string, delta: number) => {
    setOrderError('');
    setCouponError('');
    setAppliedCoupon(null);
    setCart((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) + delta) }));
  };

  useEffect(() => {
    const opts = data?.restaurant.paymentOptions;
    if (!opts) return;
    if (paymentMethod === 'PAY_AT_COUNTER' && !opts.allowPayAtCounter && opts.allowOnlinePayment) {
      setPaymentMethod('ONLINE');
    } else if (paymentMethod === 'ONLINE' && !opts.allowOnlinePayment && opts.allowPayAtCounter) {
      setPaymentMethod('PAY_AT_COUNTER');
    }
  }, [data?.restaurant.paymentOptions, paymentMethod]);

  const handleApplyCoupon = async (overrideCode?: string) => {
    if (!slug || !isOnline || cartItems.length === 0) return;
    const code = (overrideCode ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponError('');
    setApplyingCoupon(true);
    try {
      const res = await publicMenuService.validateCoupon(slug, {
        couponCode: code,
        items: cartItems.map(({ item, qty }) => ({ menuItemId: item.id, quantity: qty })),
      });
      setCouponInput(res.preview.couponCode);
      setAppliedCoupon({
        couponCode: res.preview.couponCode,
        offerTitle: res.preview.offerTitle,
        discountAmount: res.preview.discountAmount,
        taxAmount: res.preview.taxAmount,
        totalAmount: res.preview.totalAmount,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof ApiError ? err.message : 'Unable to apply coupon.');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleCallWaiter = async () => {
    if (!slug || !isOnline) return;
    setCallingWaiter(true);
    setWaiterError('');
    setWaiterFeedback('');
    try {
      const res = await publicMenuService.callWaiter(slug, { tableToken });
      setWaiterFeedback(res.message);
    } catch (err) {
      setWaiterError(err instanceof ApiError ? err.message : 'Unable to notify waiter.');
    } finally {
      setCallingWaiter(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!slug || !isOnline || cartItems.length === 0) return;
    setPlacingOrder(true);
    setOrderError('');
    try {
      let activeGuestToken = guestToken;
      if (!activeGuestToken) {
        const portal = await publicMenuService.getLoyaltyPortal(slug);
        activeGuestToken = portal.customer.guestToken;
        setGuestToken(activeGuestToken);
        if (guestStorageKey) localStorage.setItem(guestStorageKey, activeGuestToken);
      }

      const res = await publicMenuService.placeOrder(slug, {
        tableToken,
        guestToken: activeGuestToken,
        couponCode: appliedCoupon?.couponCode || null,
        paymentMethod,
        notes: orderNotes.trim() || null,
        items: cartItems.map(({ item, qty }) => ({ menuItemId: item.id, quantity: qty })),
      });
      setConfirmedOrder(res.order);
      setCart({});
      setOrderNotes('');
      setAppliedCoupon(null);
      setCouponInput('');
      setCheckoutOpen(false);
      setLoyaltyMessage('');
      setLoyaltyError('');
      void loadLoyalty(activeGuestToken).catch(() => {});
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setOrderError(err instanceof ApiError ? err.message : 'Order could not be placed.');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 text-sm"
        style={{ backgroundColor: 'var(--dinovo-surface)', color: 'var(--dinovo-slate-blue)' }}
      >
        Loading digital menu...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 text-center"
        style={{ backgroundColor: 'var(--dinovo-surface)' }}
      >
        <div
          className="max-w-sm rounded-2xl bg-[#FBF8EC] p-6 space-y-3"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          <h1 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
            Menu Unavailable
          </h1>
          <p className="text-sm" style={{ color: 'var(--dinovo-slate-blue)' }}>
            {error || 'Restaurant menu could not be found.'}
          </p>
        </div>
      </div>
    );
  }

  const { restaurant, tableSession, categories } = data;
  const isOnlineMode = restaurant.orderingMode === 'ONLINE';
  const showOfflineBanner = !isOnline || isCachedView;

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F7F2E0', color: '#3A3D3A' }}>
      {confirmedOrder ? (
        <OrderConfirmedView
          restaurantName={restaurant.name}
          order={confirmedOrder}
          loyaltyPortal={loyaltyPortal}
          onReturnToMenu={() => {
            setConfirmedOrder(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenReviews={() => void openReviewsModal()}
          onOpenLoyalty={() => void openLoyaltyModal()}
          onOpenGame={() => {
            setFunInitialTab('game');
            setActiveModal('fun');
          }}
          onOpenFilters={() => {
            setFunInitialTab('camera');
            setActiveModal('fun');
          }}
        />
      ) : (
        <div className="pb-28">
      {/* Top Minimal Brand & Sync Bar */}
      <div
        className="sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(247, 242, 224, 0.94)',
          borderBottom: '1px solid #DAC2B2',
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-logo text-[26px] sm:text-[30px] leading-none tracking-[0.06em] text-[#3A3D3A] shrink-0">
              DINOVO
            </span>
            <span className="h-4 w-px bg-[#DAC2B2] shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2 text-xs min-w-0">
              {showOfflineBanner ? (
                <span className="inline-flex items-center gap-1.5 font-semibold truncate" style={{ color: '#BF897F' }}>
                  <WifiOff className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Saved menu</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium truncate" style={{ color: '#707B6D' }}>
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: '#707B6D' }} />
                  <span className="hidden xs:inline truncate">Latest menu</span>
                  <Wifi className="h-3.5 w-3.5 xs:hidden shrink-0" />
                </span>
              )}
              {isOnline && (
                <button
                  type="button"
                  onClick={() => void loadMenu(true)}
                  className="inline-flex items-center gap-1 font-semibold underline cursor-pointer text-[#3A3D3A] shrink-0"
                  disabled={syncing}
                >
                  <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Sync</span>
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full cursor-pointer shrink-0 hover:bg-[#DAC2B2]/35"
            style={{
              backgroundColor: '#FBF8EC',
              border: '1px solid #DAC2B2',
              color: '#3A3D3A',
            }}
            aria-label="Open customer menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {showOfflineBanner && (
          <div
            className="px-4 py-1.5 text-[11px] text-center"
            style={{
              backgroundColor: 'rgba(191, 137, 127, 0.16)',
              color: '#3A3D3A',
              borderTop: '1px solid #DAC2B2',
            }}
          >
            Viewing cached offline menu{lastSyncedAt ? ` · Last updated ${new Date(lastSyncedAt).toLocaleString()}` : ''}. Availability and prices may have changed.
          </div>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 space-y-5 sm:space-y-6">
        {/* Editorial Hero Header Card with Salmon Arch & Botanical Leaf */}
        <header
          className={`rounded-3xl bg-[#FBF8EC] p-5 sm:p-7 shadow-[0_14px_34px_-22px_rgba(58,61,58,0.22)] ${
            restaurant.theme?.fontPreference === 'classic'
              ? 'font-serif'
              : restaurant.theme?.fontPreference === 'compact'
              ? 'tracking-tight'
              : ''
          }`}
          style={{ border: '1px solid #DAC2B2' }}
        >
          <div className="flex items-center gap-4 sm:gap-7">
            {/* Architectural Soft Sandstone Frame + Salmon Pink Arch + Botanical Sprig */}
            <div
              className="relative shrink-0 w-[76px] h-[94px] sm:w-[104px] sm:h-[126px] rounded-t-full p-1.5 flex items-end justify-center"
              style={{
                border: '1.5px solid #DAC2B2',
                backgroundColor: '#F7F2E0',
              }}
              aria-hidden="true"
            >
              <div
                className="relative w-full h-full rounded-t-full overflow-hidden flex items-end justify-center"
                style={{
                  background: 'linear-gradient(180deg, #CA968C 0%, #BF897F 100%)',
                }}
              >
                <svg viewBox="0 0 80 100" className="w-[78%] h-[86%]" fill="none">
                  <path
                    d="M42 96C40 66 36 40 46 16"
                    stroke="#F7F2E0"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeOpacity="0.85"
                  />
                  <path
                    d="M46 16C42 7 49 2 54 6C55 13 50 17 46 16Z"
                    fill="#707B6D"
                    fillOpacity="0.45"
                    stroke="#F7F2E0"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M41 36C29 33 22 25 25 18C34 19 41 26 41 36Z"
                    fill="#707B6D"
                    fillOpacity="0.42"
                    stroke="#F7F2E0"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M40 54C52 51 60 44 57 36C48 37 41 44 40 54Z"
                    fill="#707B6D"
                    fillOpacity="0.4"
                    stroke="#F7F2E0"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M40 70C28 69 20 62 23 54C32 54 39 60 40 70Z"
                    fill="#707B6D"
                    fillOpacity="0.35"
                    stroke="#F7F2E0"
                    strokeWidth="1.1"
                  />
                  <path
                    d="M41 83C52 82 60 76 57 68C49 68 42 74 41 83Z"
                    fill="#707B6D"
                    fillOpacity="0.3"
                    stroke="#F7F2E0"
                    strokeWidth="1.1"
                  />
                </svg>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <h1 className="font-fraunces text-2xl sm:text-4xl font-semibold tracking-tight leading-tight text-[#3A3D3A]">
                  {restaurant.name}
                </h1>
                {restaurant.description && (
                  <p className="font-fraunces italic text-xs sm:text-base mt-1 leading-relaxed" style={{ color: '#707B6D' }}>
                    {restaurant.description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {tableSession?.identified && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: '#F7F2E0',
                      border: '1px solid #DAC2B2',
                      color: '#3A3D3A',
                    }}
                  >
                    {tableSession.tableName} detected
                  </span>
                )}
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: '#F7F2E0',
                    border: '1px solid #DAC2B2',
                    color: '#3A3D3A',
                  }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#707B6D' }} />
                  {isOnlineMode ? 'Online Ordering Mode' : 'Order via Waiter'}
                </span>
                {restaurant.averageRating !== null && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: '#F7F2E0',
                      border: '1px solid #DAC2B2',
                      color: '#3A3D3A',
                    }}
                  >
                    <Star className="h-3.5 w-3.5 fill-[#BF897F] text-[#BF897F]" />
                    {restaurant.averageRating} ({restaurant.reviewCount})
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Invalid / Revoked Table Token Warning */}
        {tableSession && !tableSession.identified && (
          <div
            role="alert"
            className="rounded-2xl px-4 py-3 text-xs flex items-center gap-2"
            style={{
              backgroundColor: 'rgba(191, 137, 127, 0.2)',
              color: '#3A3D3A',
              border: '1px solid rgba(191, 137, 127, 0.5)',
            }}
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{tableSession.reason}</span>
          </div>
        )}

        {/* Search, Veg Toggle, Category Pills & Offers */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2"
                style={{ color: '#707B6D' }}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes, drinks..."
                className="w-full min-h-[44px] rounded-full pl-11 pr-4 py-2 text-sm focus:outline-none"
                style={{
                  backgroundColor: '#FBF8EC',
                  border: '1px solid #DAC2B2',
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              role="switch"
              aria-checked={vegOnly}
              className="inline-flex items-center justify-between sm:justify-center gap-2.5 min-h-[44px] rounded-full px-4 text-xs font-semibold cursor-pointer shrink-0 self-start sm:self-auto"
              style={{
                backgroundColor: '#FBF8EC',
                color: '#3A3D3A',
                border: vegOnly ? '1.5px solid #707B6D' : '1px solid #DAC2B2',
              }}
            >
              <span>Veg Only</span>
              <span
                className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors"
                style={{ backgroundColor: vegOnly ? '#707B6D' : '#DAC2B2' }}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-[#FBF8EC] transition-transform ${
                    vegOnly ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="shrink-0 min-h-[40px] rounded-full px-4 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: selectedCategory === 'ALL' ? '#3A3D3A' : '#FBF8EC',
                  color: selectedCategory === 'ALL' ? '#F7F2E0' : '#707B6D',
                  border: selectedCategory === 'ALL' ? '1px solid #3A3D3A' : '1px solid #DAC2B2',
                }}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className="shrink-0 min-h-[40px] rounded-full px-4 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: selectedCategory === cat.id ? '#3A3D3A' : '#FBF8EC',
                    color: selectedCategory === cat.id ? '#F7F2E0' : '#707B6D',
                    border: selectedCategory === cat.id ? '1px solid #3A3D3A' : '1px solid #DAC2B2',
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {data.activeOffers && data.activeOffers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {data.activeOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm"
                    style={{
                      backgroundColor: '#BF897F',
                      color: '#F7F2E0',
                    }}
                  >
                    {offer.couponCode ? (
                      <>
                        <span>Code: {offer.couponCode}</span>
                        <span className="opacity-75">·</span>
                        <span>{offer.title}</span>
                      </>
                    ) : (
                      <span>{offer.title}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Menu Categories & Compact High-Density Dish Cards */}
        <div className="space-y-6 pb-4">
          {filteredCategories.length === 0 ? (
            <div
              className="rounded-3xl bg-[#FBF8EC] py-12 px-6 text-center text-sm"
              style={{ border: '1px solid #DAC2B2', color: '#707B6D' }}
            >
              No menu items match your filter.
            </div>
          ) : (
            filteredCategories.map((cat) => {
              const isCollapsed = Boolean(collapsedCategories[cat.id]) && !search.trim();
              const isExpandedAll =
                selectedCategory !== 'ALL' ||
                Boolean(search.trim()) ||
                Boolean(expandedCategories[cat.id]);
              const visibleItems = isExpandedAll
                ? cat.items
                : cat.items.slice(0, CATEGORY_PREVIEW_LIMIT);
              const hiddenCount = cat.items.length - visibleItems.length;

              return (
                <section key={cat.id} className="space-y-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedCategories((prev) => ({
                            ...prev,
                            [cat.id]: !prev[cat.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-left cursor-pointer group"
                        aria-expanded={!isCollapsed}
                      >
                        <span style={{ color: '#707B6D' }}>
                          {isCollapsed ? (
                            <ChevronRight className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                        <h2 className="font-fraunces text-lg sm:text-xl font-semibold text-[#3A3D3A] capitalize">
                          {cat.name}
                        </h2>
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: '#FBF8EC',
                            border: '1px solid #DAC2B2',
                            color: '#707B6D',
                          }}
                        >
                          {cat.items.length}
                        </span>
                      </button>
                      <span className="h-px flex-1 bg-[#DAC2B2]" aria-hidden="true" />
                    </div>
                    {cat.description && !isCollapsed && (
                      <p className="text-xs mt-1 pl-5" style={{ color: '#707B6D' }}>
                        {cat.description}
                      </p>
                    )}
                  </div>

                  {!isCollapsed && (
                    <>
                      <div
                        className="rounded-2xl bg-[#FBF8EC] overflow-hidden divide-y"
                        style={{
                          border: '1px solid #DAC2B2',
                          borderColor: '#DAC2B2',
                        }}
                      >
                        {visibleItems.map((item) => {
                          const qty = cart[item.id] || 0;
                          return (
                            <div
                              key={item.id}
                              data-dish-row="true"
                              className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors hover:bg-[#F7F2E0]/55 ${
                                !item.isAvailable ? 'opacity-55' : ''
                              }`}
                              style={{ borderColor: 'rgba(218, 194, 178, 0.65)' }}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0"
                                    style={{ borderColor: item.isVeg ? '#707B6D' : '#BF897F' }}
                                    title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{
                                        backgroundColor: item.isVeg ? '#707B6D' : '#BF897F',
                                      }}
                                    />
                                  </span>
                                  <h3 className="font-semibold text-sm text-[#3A3D3A] leading-snug truncate">
                                    {item.name}
                                  </h3>
                                  {item.isRecommended && (
                                    <span
                                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                      style={{
                                        backgroundColor: 'rgba(191, 137, 127, 0.2)',
                                        color: '#3A3D3A',
                                      }}
                                    >
                                      Popular
                                    </span>
                                  )}
                                </div>

                                <p className="text-xs mt-1 font-medium" style={{ color: '#707B6D' }}>
                                  ₹{item.price.toFixed(2)}
                                  {item.description ? ` · ${item.description}` : ''}
                                  {!item.isAvailable ? ' · Unavailable' : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {isOnlineMode && item.isAvailable && (
                                  <div>
                                    {qty === 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => adjustCart(item.id, 1)}
                                        className="min-h-[36px] rounded-full px-4 py-1 text-xs font-semibold cursor-pointer hover:opacity-90"
                                        style={{
                                          backgroundColor: '#3A3D3A',
                                          color: '#F7F2E0',
                                        }}
                                      >
                                        Add
                                      </button>
                                    ) : (
                                      <div
                                        className="inline-flex items-center gap-2 min-h-[36px] rounded-full px-2.5 py-1"
                                        style={{
                                          backgroundColor: '#3A3D3A',
                                          color: '#F7F2E0',
                                        }}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => adjustCart(item.id, -1)}
                                          className="cursor-pointer p-1"
                                          aria-label={`Decrease ${item.name}`}
                                        >
                                          <Minus className="h-3 w-3" />
                                        </button>
                                        <span className="text-xs font-bold">{qty}</span>
                                        <button
                                          type="button"
                                          onClick={() => adjustCart(item.id, 1)}
                                          className="cursor-pointer p-1"
                                          aria-label={`Increase ${item.name}`}
                                        >
                                          <Plus className="h-3 w-3" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {selectedCategory === 'ALL' &&
                        !search.trim() &&
                        cat.items.length > CATEGORY_PREVIEW_LIMIT && (
                          <div className="pt-1 flex justify-center sm:justify-start">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCategories((prev) => ({
                                  ...prev,
                                  [cat.id]: !prev[cat.id],
                                }))
                              }
                              className="min-h-[36px] rounded-full px-4 py-1 text-xs font-semibold cursor-pointer"
                              style={{
                                backgroundColor: '#FBF8EC',
                                border: '1px solid #DAC2B2',
                                color: '#3A3D3A',
                              }}
                            >
                              {hiddenCount > 0
                                ? `Show all ${cat.items.length} in ${cat.name}`
                                : `Show fewer in ${cat.name}`}
                            </button>
                          </div>
                        )}
                    </>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Bottom Action Pill Bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 p-3 sm:p-4 pointer-events-none">
        <div
          className="pointer-events-auto max-w-xl mx-auto rounded-full px-5 py-2.5 shadow-2xl flex items-center justify-between gap-3"
          style={{
            backgroundColor: '#3A3D3A',
            color: '#F7F2E0',
            border: '1px solid rgba(218, 194, 178, 0.28)',
          }}
        >
          {!isOnlineMode ? (
            <>
              <div className="flex items-center gap-2.5 text-xs min-w-0">
                <Utensils className="h-4 w-4 shrink-0" style={{ color: '#BF897F' }} />
                <div className="min-w-0">
                  {isOnline ? (
                    <>
                      <p className="font-semibold truncate">
                        {waiterFeedback ||
                          (tableSession?.identified
                            ? `Ready to order at ${tableSession.tableName}`
                            : 'Ready to order')}
                      </p>
                      {waiterError && (
                        <p className="text-[11px] truncate" style={{ color: '#DAC2B2' }}>
                          {waiterError}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="font-semibold truncate">Ask your waiter to place your order.</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isOnline && restaurant.phone && (
                  <a
                    href={`tel:${restaurant.phone}`}
                    className="inline-flex items-center gap-1 min-h-[40px] rounded-full px-4 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: '#BF897F',
                      color: '#F7F2E0',
                    }}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                )}
                {isOnline && (
                  <button
                    type="button"
                    disabled={callingWaiter}
                    onClick={handleCallWaiter}
                    className="inline-flex items-center gap-1.5 min-h-[42px] rounded-full px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-60 hover:brightness-105"
                    style={{
                      backgroundColor: '#BF897F',
                      color: '#F7F2E0',
                    }}
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    {callingWaiter ? 'Calling...' : 'Call Waiter'}
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5 text-xs min-w-0">
                <ShoppingBag className="h-4 w-4 shrink-0" style={{ color: '#BF897F' }} />
                <div className="min-w-0">
                  <p className="font-bold truncate">
                    {cartSummary.count === 0
                      ? 'Add items to cart'
                      : `${cartSummary.count} item${cartSummary.count > 1 ? 's' : ''} added · ₹${
                          Number.isInteger(cartSummary.total)
                            ? cartSummary.total
                            : cartSummary.total.toFixed(2)
                        }`}
                  </p>
                  <p className="text-[11px] opacity-80 truncate">
                    {!isOnline
                      ? 'Reconnect to submit order'
                      : tableSession?.identified
                      ? `Table: ${tableSession.tableName}`
                      : 'General menu'}
                  </p>
                </div>
              </div>
              {cartSummary.count > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="min-h-[42px] rounded-full px-5 py-2 text-xs font-bold cursor-pointer shrink-0 hover:brightness-105"
                  style={{
                    backgroundColor: '#BF897F',
                    color: '#F7F2E0',
                  }}
                >
                  View Order →
                </button>
              )}
            </>
          )}
        </div>
      </div>
        </div>
      )}

      {/* Exact 4-Option Top-Right Hamburger Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.48)' }}
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-[#FBF8EC] h-full p-5 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div
                className="flex items-center justify-between pb-4"
                style={{ borderBottom: '1px solid var(--dinovo-border)' }}
              >
                <span className="font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  {restaurant.name}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav aria-label="Customer options" className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => void openReviewsModal()}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold hover:bg-[#F7F2E0] cursor-pointer"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  Reviews &amp; Feedback
                </button>

                <button
                  type="button"
                  onClick={() => void openLoyaltyModal()}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold hover:bg-[#F7F2E0] cursor-pointer"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  <Gift className="h-4 w-4" />
                  Loyalty Points &amp; Streaks
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setFunInitialTab('game');
                    setActiveModal('fun');
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold hover:bg-[#F7F2E0] cursor-pointer"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  <Gamepad2 className="h-4 w-4" />
                  Fun Zone
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setActiveModal('about');
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold hover:bg-[#F7F2E0] cursor-pointer"
                  style={{ color: 'var(--dinovo-navy)' }}
                >
                  <Info className="h-4 w-4" />
                  About Restaurant
                </button>
              </nav>
            </div>

            <p className="text-[11px] text-center" style={{ color: '#707B6D' }}>
              Powered by <span className="font-logo text-sm tracking-[0.06em] text-[#3A3D3A]">DINOVO</span>
            </p>
          </div>
        </div>
      )}

      {/* 1. Reviews & Feedback Modal */}
      {activeModal === 'reviews' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.56)' }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FBF8EC] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto" style={{ border: '1px solid var(--dinovo-border)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Reviews &amp; Feedback
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 cursor-pointer"
                aria-label="Close reviews"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!isOnline ? (
              <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                An internet connection is required to view and submit reviews.
              </p>
            ) : (
              <>
                {reviewMessage && (
                  <div
                    className="rounded-xl px-3 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'rgba(112, 123, 109, 0.18)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    {reviewMessage}
                  </div>
                )}
                {reviewError && (
                  <div
                    role="alert"
                    className="rounded-xl px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'rgba(191, 137, 127, 0.24)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    {reviewError}
                  </div>
                )}

                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div>
                    <p className="text-xs font-medium mb-1">Your Rating</p>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1 cursor-pointer"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`h-6 w-6 ${
                              star <= reviewRating
                                ? 'fill-[#BF897F] text-[#BF897F]'
                                : 'text-[#DAC2B2]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Your Name (optional)"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your dining experience..."
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                  >
                    Submit Feedback
                  </button>
                </form>

                {reviewsData && (
                  <div className="pt-3 space-y-2.5" style={{ borderTop: '1px solid var(--dinovo-border)' }}>
                    <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      Guest Reviews ({reviewsData.totalReviews})
                    </p>
                    {reviewsData.reviews.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        Be the first to leave feedback!
                      </p>
                    ) : (
                      reviewsData.reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-xl p-3 text-xs space-y-1"
                          style={{ backgroundColor: 'var(--dinovo-surface)' }}
                        >
                          <div className="flex justify-between font-bold">
                            <span>{rev.reviewerName}</span>
                            <span>{'★'.repeat(rev.rating)}</span>
                          </div>
                          {rev.comment && <p>{rev.comment}</p>}
                          {rev.ownerReply && (
                            <p className="pt-1 text-[11px] font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                              Restaurant reply: {rev.ownerReply}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 2. Loyalty Points & Streaks Modal */}
      {activeModal === 'loyalty' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.56)' }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FBF8EC] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto" style={{ border: '1px solid var(--dinovo-border)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Loyalty Points &amp; Streaks
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 cursor-pointer"
                aria-label="Close loyalty"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!isOnline ? (
              <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Reconnect to the internet to check your verified points and rewards.
              </p>
            ) : !loyaltyPortal ? (
              <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                Loading loyalty profile...
              </p>
            ) : (
              <>
                {loyaltyMessage && (
                  <div
                    className="rounded-xl px-3 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'rgba(112, 123, 109, 0.18)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    {loyaltyMessage}
                  </div>
                )}
                {loyaltyError && (
                  <div
                    role="alert"
                    className="rounded-xl px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'rgba(191, 137, 127, 0.24)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    {loyaltyError}
                  </div>
                )}

                <div
                  className="rounded-2xl p-4 space-y-2"
                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs opacity-80">Available Points</p>
                      <p className="text-2xl font-extrabold">{loyaltyPortal.customer.loyaltyPoints}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs opacity-80">Guest Code</p>
                      <p className="font-mono text-sm font-bold" style={{ color: 'var(--dinovo-powder-blue)' }}>
                        {loyaltyPortal.customer.guestCode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs pt-1 opacity-90">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5" />
                      Streak: {loyaltyPortal.customer.currentStreak} day(s)
                    </span>
                    <span>Visits: {loyaltyPortal.customer.totalVisits}</span>
                  </div>
                  <p className="text-[11px] opacity-75">
                    {loyaltyPortal.orderingMode === 'MANUAL'
                      ? 'Show your Guest Code to your waiter or cashier to verify visits.'
                      : 'Completed online orders earn points automatically.'}
                  </p>
                </div>

                {/* Reward Milestones */}
                <div className="space-y-2">
                  <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    Available Rewards
                  </p>
                  {loyaltyPortal.milestones.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      No reward milestones configured yet.
                    </p>
                  ) : (
                    loyaltyPortal.milestones.map((m) => {
                      const eligible = loyaltyPortal.customer.loyaltyPoints >= m.pointsRequired;
                      return (
                        <div
                          key={m.id}
                          className="rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                          style={{ backgroundColor: 'var(--dinovo-surface)' }}
                        >
                          <div>
                            <p className="font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                              {m.title} ({m.pointsRequired} pts)
                            </p>
                            <p style={{ color: 'var(--dinovo-slate-blue)' }}>{m.rewardValue}</p>
                          </div>
                          <button
                            type="button"
                            disabled={!eligible}
                            onClick={() => void handleRedeemMilestone(m.id)}
                            className="rounded-lg px-3 py-1.5 font-semibold cursor-pointer disabled:opacity-45"
                            style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                          >
                            Redeem
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Optional Mobile Recovery */}
                <form
                  onSubmit={handleRecoverLoyalty}
                  className="pt-3 space-y-2"
                  style={{ borderTop: '1px solid var(--dinovo-border)' }}
                >
                  <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    Optional Mobile Recovery
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    {loyaltyPortal.customer.mobile
                      ? `Linked mobile: ${loyaltyPortal.customer.mobile}`
                      : 'Link your mobile number to recover points across devices.'}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      required
                      value={recoverMobile}
                      onChange={(e) => setRecoverMobile(e.target.value)}
                      placeholder="Mobile number"
                      className="flex-1 rounded-xl px-3 py-1.5 text-xs"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                    <input
                      type="text"
                      value={recoverName}
                      onChange={(e) => setRecoverName(e.target.value)}
                      placeholder="Name"
                      className="w-24 rounded-xl px-2.5 py-1.5 text-xs"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                    <button
                      type="submit"
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                    >
                      Save
                    </button>
                  </div>
                </form>

                {/* Transaction History */}
                {loyaltyPortal.transactions.length > 0 && (
                  <div className="pt-2 space-y-1.5" style={{ borderTop: '1px solid var(--dinovo-border)' }}>
                    <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      Recent Activity
                    </p>
                    {loyaltyPortal.transactions.slice(0, 6).map((tx) => (
                      <div key={tx.id} className="flex justify-between text-xs">
                        <span style={{ color: 'var(--dinovo-slate-blue)' }}>{tx.description}</span>
                        <strong>{tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. Fun Zone Modal */}
      {activeModal === 'fun' && (
        <FunZoneModal
          restaurantName={restaurant.name}
          initialTab={funInitialTab}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* 4. About Restaurant Modal */}
      {activeModal === 'about' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.56)' }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FBF8EC] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto" style={{ border: '1px solid var(--dinovo-border)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                About {restaurant.name}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 cursor-pointer"
                aria-label="Close about"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {restaurant.story && (
              <p className="text-sm leading-relaxed" style={{ color: 'var(--dinovo-navy)' }}>
                {restaurant.story}
              </p>
            )}
            {restaurant.description && (
              <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                {restaurant.description}
              </p>
            )}

            <div className="space-y-2 text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {restaurant.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{restaurant.address}</span>
                </p>
              )}
              {restaurant.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" />
                  <a href={`tel:${restaurant.phone}`} className="underline">
                    {restaurant.phone}
                  </a>
                </p>
              )}
              {restaurant.openingHours && (
                <div className="rounded-xl p-3 space-y-1" style={{ backgroundColor: 'var(--dinovo-surface)' }}>
                  <p className="font-bold flex items-center gap-1.5" style={{ color: 'var(--dinovo-navy)' }}>
                    <Clock className="h-3.5 w-3.5" />
                    Opening Hours
                  </p>
                  {Object.entries(restaurant.openingHours).map(([k, v]) => (
                    <p key={k} className="flex justify-between">
                      <span className="capitalize">{k}</span>
                      <strong>{v}</strong>
                    </p>
                  ))}
                </div>
              )}
              {restaurant.socialLinks && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {Object.entries(restaurant.socialLinks).map(([label, url]) => (
                    <a
                      key={label}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full px-3 py-1 text-xs font-semibold capitalize underline"
                      style={{
                        backgroundColor: 'var(--dinovo-surface)',
                        color: 'var(--dinovo-navy)',
                      }}
                    >
                      {label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mode B Cart & Checkout Modal */}
      {checkoutOpen && isOnlineMode && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(58, 61, 58, 0.52)' }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#FBF8EC] p-6 space-y-4 shadow-xl"
            style={{ border: '1px solid var(--dinovo-border)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Order Summary
              </h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="p-1 cursor-pointer"
                aria-label="Close order summary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
              {tableSession?.identified
                ? `Ordering for: ${tableSession.tableName}`
                : 'General Restaurant QR — no table assigned.'}
            </p>

            {orderError && (
              <div
                role="alert"
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'rgba(226, 202, 216, 0.5)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                {orderError}
              </div>
            )}

            <div className="max-h-56 overflow-y-auto space-y-2 divide-y" style={{ borderColor: 'var(--dinovo-border)' }}>
              {cartItems.map(({ item, qty }) => (
                <div key={item.id} className="pt-2 flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold truncate" style={{ color: 'var(--dinovo-navy)' }}>
                      {item.name}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      ₹{item.price.toFixed(2)} × {qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => adjustCart(item.id, -1)}
                      className="rounded px-2 py-0.5 text-xs border cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => adjustCart(item.id, 1)}
                      className="rounded px-2 py-0.5 text-xs border cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'PAY_AT_COUNTER' | 'ONLINE')}
                className="w-full rounded-xl px-3 py-2 text-sm bg-[#F7F2E0]"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              >
                {(restaurant.paymentOptions?.allowPayAtCounter ?? true) && (
                  <option value="PAY_AT_COUNTER">Pay at Counter / Waiter</option>
                )}
                {restaurant.paymentOptions?.allowOnlinePayment && (
                  <option value="ONLINE">Online Payment</option>
                )}
              </select>
              {restaurant.paymentOptions?.paymentNote && (
                <p className="text-[11px] mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  {restaurant.paymentOptions.paymentNote}
                </p>
              )}
              {paymentMethod === 'ONLINE' && restaurant.paymentOptions?.upiId && (
                <p className="text-[11px] mt-0.5 font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                  UPI ID: {restaurant.paymentOptions.upiId}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium">Promo / Coupon Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 rounded-xl px-3 py-2 text-sm uppercase"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                      setCouponError('');
                    }}
                    className="rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!isOnline || applyingCoupon || !couponInput.trim()}
                    onClick={() => void handleApplyCoupon()}
                    className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: '#BF897F',
                      color: '#F7F2E0',
                    }}
                  >
                    {applyingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                )}
              </div>
              {couponError && (
                <p className="text-xs font-medium" style={{ color: '#BF897F' }}>{couponError}</p>
              )}
              {appliedCoupon && (
                <p className="text-xs font-medium" style={{ color: '#707B6D' }}>
                  Applied {appliedCoupon.couponCode} ({appliedCoupon.offerTitle}) · -₹
                  {appliedCoupon.discountAmount.toFixed(2)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Cooking Notes (Optional)</label>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Less spicy, extra napkins..."
                className="w-full rounded-xl px-3 py-2 text-sm"
                style={{ border: '1px solid var(--dinovo-border-strong)' }}
              />
            </div>

            <div
              className="pt-3 space-y-1 text-xs"
              style={{ borderTop: '1px solid var(--dinovo-border)', color: 'var(--dinovo-slate-blue)' }}
            >
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{cartSummary.total.toFixed(2)}</span>
              </div>
              {appliedCoupon && appliedCoupon.discountAmount > 0 && (
                <div className="flex justify-between font-medium" style={{ color: '#707B6D' }}>
                  <span>Discount ({appliedCoupon.couponCode})</span>
                  <span>-₹{appliedCoupon.discountAmount.toFixed(2)}</span>
                </div>
              )}
              {restaurant.taxConfig?.taxEnabled && (
                <div className="flex justify-between">
                  <span>
                    {restaurant.taxConfig.taxLabel} ({restaurant.taxConfig.taxRate}%)
                  </span>
                  <span>
                    ₹
                    {(
                      appliedCoupon?.taxAmount ??
                      ((cartSummary.total - (appliedCoupon?.discountAmount || 0)) *
                        restaurant.taxConfig.taxRate) /
                        100
                    ).toFixed(2)}
                  </span>
                </div>
              )}
              <div
                className="pt-1 flex items-center justify-between font-bold text-base"
                style={{ color: 'var(--dinovo-navy)' }}
              >
                <span>Total</span>
                <span>
                  ₹
                  {(
                    appliedCoupon?.totalAmount ??
                    cartSummary.total +
                      (restaurant.taxConfig?.taxEnabled
                        ? (cartSummary.total * restaurant.taxConfig.taxRate) / 100
                        : 0)
                  ).toFixed(2)}
                </span>
              </div>
            </div>

            {!isOnline && (
              <p className="text-xs font-medium" style={{ color: 'var(--dinovo-navy)' }}>
                You are offline. Reconnect to the internet to confirm your order.
              </p>
            )}

            <button
              type="button"
              disabled={!isOnline || placingOrder || cartItems.length === 0}
              onClick={handlePlaceOrder}
              className="w-full rounded-xl px-4 py-3 text-sm font-bold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
            >
              {!isOnline
                ? 'Offline — Reconnect to Confirm'
                : placingOrder
                ? 'Submitting Order...'
                : 'Confirm Order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
