import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Plus, Sparkles, Tag, Ticket, Trash2 } from 'lucide-react';
import { ProLockGate } from '../../components/ProLockGate';
import { useAuth } from '../../context/AuthContext';
import { isProRestaurant, PRO_PRICING } from '../../lib/plan';
import { ApiError } from '../../services/api';
import {
  managementService,
  type OfferRecord,
  type RestaurantSettingsRecord,
  type SettingsBundleResponse,
} from '../../services/managementService';
import { restaurantService } from '../../services/restaurantService';
import type { OrderingMode } from '../../types/dashboard';

type SettingsTab =
  | 'profile'
  | 'offers'
  | 'subscription'
  | 'payments'
  | 'notifications'
  | 'tax'
  | 'qr'
  | 'account'
  | 'support'
  | 'ordering-mode';

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string; proOnly?: boolean }> = [
  { id: 'profile', label: 'Restaurant Profile' },
  { id: 'ordering-mode', label: 'Ordering Mode' },
  { id: 'offers', label: 'Offers & Discounts' },
  { id: 'payments', label: 'Payment Settings', proOnly: true },
  { id: 'tax', label: 'Tax & Invoice', proOnly: true },
  { id: 'notifications', label: 'Notifications', proOnly: true },
  { id: 'qr', label: 'QR Code Settings' },
  { id: 'subscription', label: 'Subscription & Billing' },
  { id: 'account', label: 'Security & Account' },
  { id: 'support', label: 'Help & Support', proOnly: true },
];

const HELP_FAQS = [
  {
    q: 'Do my QR codes stop working if I switch between Manual and Online Ordering?',
    a: 'No. Every table has a single permanent QR token. Switching ordering modes updates your live customer page automatically without reprinting any QR codes.',
  },
  {
    q: 'How does the Offline Digital Menu work?',
    a: 'Once a customer loads your menu online, Dinovo caches menu items and categories in IndexedDB and Cache Storage so repeat offline visits still work seamlessly.',
  },
  {
    q: 'Do manual-ordering restaurants need staff accounts?',
    a: 'No. Staff records are completely optional and only needed if you choose to track staff roles and permissions.',
  },
];

export function SettingsPage() {
  const { owner, restaurant, updateRestaurantState, updateOwnerState, refreshSession } = useAuth();
  const isPro = isProRestaurant(restaurant);
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Restaurant Profile state
  const [profile, setProfile] = useState({
    name: '',
    description: '',
    story: '',
    address: '',
    phone: '',
    email: '',
    weekdaysHours: '',
    weekendsHours: '',
    instagramUrl: '',
    websiteUrl: '',
    status: 'DRAFT' as 'DRAFT' | 'ACTIVE',
  });

  const [orderingMode, setOrderingMode] = useState<OrderingMode>('MANUAL');

  // Account state
  const [account, setAccount] = useState({
    name: '',
    email: '',
    mobile: '',
    currentPassword: '',
    newPassword: '',
  });

  // Phase 6 Settings Bundle
  const [bundle, setBundle] = useState<SettingsBundleResponse | null>(null);
  const [bundleLoading, setBundleLoading] = useState(true);
  const [adminProRequests, setAdminProRequests] = useState<
    Awaited<ReturnType<typeof managementService.listAdminProRequests>>['requests']
  >([]);
  const isFounder = owner?.email?.toLowerCase() === 'dhruv034@gmail.com';

  // Offer Form state
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerForm, setOfferForm] = useState({
    title: '',
    description: '',
    discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED',
    discountValue: '10',
    couponCode: '',
    minOrderAmount: '0',
    maxDiscount: '',
    startsAt: '',
    endsAt: '',
    isActive: true,
  });

  // Support ticket state
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'MENU_QR' as 'MENU_QR' | 'ORDERING' | 'OFFLINE' | 'LOYALTY' | 'BILLING' | 'OTHER',
    message: '',
  });

  const loadSettingsBundle = useCallback(async () => {
    try {
      const data = await managementService.getSettingsBundle();
      setBundle(data);
      if (isFounder) {
        managementService
          .listAdminProRequests()
          .then((r) => setAdminProRequests(r.requests))
          .catch(() => {});
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load restaurant settings.');
    } finally {
      setBundleLoading(false);
    }
  }, [isFounder]);

  useEffect(() => {
    void loadSettingsBundle();
  }, [loadSettingsBundle]);

  useEffect(() => {
    if (restaurant) {
      setProfile({
        name: restaurant.name || '',
        description: restaurant.description || '',
        story: restaurant.story || '',
        address: restaurant.address || '',
        phone: restaurant.phone || '',
        email: restaurant.email || '',
        weekdaysHours: restaurant.openingHours?.weekdays || '',
        weekendsHours: restaurant.openingHours?.weekends || '',
        instagramUrl: restaurant.socialLinks?.instagram || '',
        websiteUrl: restaurant.socialLinks?.website || '',
        status: restaurant.status === 'ACTIVE' ? 'ACTIVE' : 'DRAFT',
      });
      setOrderingMode(restaurant.orderingMode);
    }
    if (owner) {
      setAccount((prev) => ({
        ...prev,
        name: owner.name || '',
        email: owner.email || '',
        mobile: owner.mobile || '',
      }));
    }
  }, [restaurant, owner]);

  const clearStatus = () => {
    setFeedback('');
    setError('');
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    clearStatus();
    setSaving(true);
    try {
      const openingHours: Record<string, string> = {};
      if (profile.weekdaysHours.trim()) openingHours.weekdays = profile.weekdaysHours.trim();
      if (profile.weekendsHours.trim()) openingHours.weekends = profile.weekendsHours.trim();

      const socialLinks: Record<string, string> = {};
      if (profile.instagramUrl.trim()) socialLinks.instagram = profile.instagramUrl.trim();
      if (profile.websiteUrl.trim()) socialLinks.website = profile.websiteUrl.trim();

      const res = await restaurantService.updateProfile({
        name: profile.name,
        description: profile.description,
        story: profile.story,
        address: profile.address,
        phone: profile.phone,
        email: profile.email,
        openingHours: Object.keys(openingHours).length > 0 ? openingHours : null,
        socialLinks: Object.keys(socialLinks).length > 0 ? socialLinks : null,
        status: profile.status,
      });
      updateRestaurantState(res.restaurant);
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save restaurant profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOrderingMode = async (mode: OrderingMode) => {
    clearStatus();
    setSaving(true);
    try {
      const res = await restaurantService.updateOrderingMode(mode);
      setOrderingMode(res.restaurant.orderingMode);
      updateRestaurantState(res.restaurant);
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update ordering mode.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAccount = async (e: FormEvent) => {
    e.preventDefault();
    clearStatus();
    setSaving(true);
    try {
      const res = await restaurantService.updateAccount({
        name: account.name,
        email: account.email,
        mobile: account.mobile || null,
        ...(account.newPassword
          ? { currentPassword: account.currentPassword, newPassword: account.newPassword }
          : {}),
      });
      updateOwnerState(res.owner);
      setAccount((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
      setFeedback(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Failed to update account.'
      );
    } finally {
      setSaving(false);
    }
  };

  const resetOfferForm = () => {
    setEditingOfferId(null);
    setOfferForm({
      title: '',
      description: '',
      discountType: 'PERCENTAGE',
      discountValue: '10',
      couponCode: '',
      minOrderAmount: '0',
      maxDiscount: '',
      startsAt: '',
      endsAt: '',
      isActive: true,
    });
  };

  const startEditOffer = (offer: OfferRecord) => {
    clearStatus();
    setEditingOfferId(offer.id);
    setOfferForm({
      title: offer.title,
      description: offer.description || '',
      discountType: offer.discountType,
      discountValue: String(offer.discountValue),
      couponCode: offer.couponCode || '',
      minOrderAmount: String(offer.minOrderAmount),
      maxDiscount: offer.maxDiscount !== null ? String(offer.maxDiscount) : '',
      startsAt: offer.startsAt ? offer.startsAt.slice(0, 10) : '',
      endsAt: offer.endsAt ? offer.endsAt.slice(0, 10) : '',
      isActive: offer.isActive,
    });
  };

  const handleSaveOffer = async (e: FormEvent) => {
    e.preventDefault();
    clearStatus();
    setSaving(true);
    try {
      const payload = {
        title: offerForm.title,
        description: offerForm.description || null,
        discountType: offerForm.discountType,
        discountValue: Number(offerForm.discountValue),
        couponCode: offerForm.couponCode.trim() || null,
        minOrderAmount: Number(offerForm.minOrderAmount || 0),
        maxDiscount: offerForm.maxDiscount.trim() ? Number(offerForm.maxDiscount) : null,
        startsAt: offerForm.startsAt ? new Date(`${offerForm.startsAt}T00:00:00Z`).toISOString() : null,
        endsAt: offerForm.endsAt ? new Date(`${offerForm.endsAt}T23:59:59Z`).toISOString() : null,
        isActive: offerForm.isActive,
      };
      if (editingOfferId) {
        const res = await managementService.updateOffer(editingOfferId, payload);
        setFeedback(res.message);
      } else {
        const res = await managementService.createOffer(payload);
        setFeedback(res.message);
      }
      resetOfferForm();
      await loadSettingsBundle();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Failed to save offer.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOffer = async (offer: OfferRecord) => {
    clearStatus();
    try {
      const res = await managementService.updateOffer(offer.id, { isActive: !offer.isActive });
      setFeedback(res.message);
      await loadSettingsBundle();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to toggle offer.');
    }
  };

  const handleDeleteOffer = async (id: string) => {
    clearStatus();
    try {
      const res = await managementService.deleteOffer(id);
      setFeedback(res.message);
      if (editingOfferId === id) resetOfferForm();
      await loadSettingsBundle();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete offer.');
    }
  };

  const updateLocalSettings = (patch: Partial<RestaurantSettingsRecord>) => {
    setBundle((prev) => (prev ? { ...prev, settings: { ...prev.settings, ...patch } } : prev));
  };

  const handleSavePayments = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.updatePayments({
        allowPayAtCounter: bundle.settings.allowPayAtCounter,
        allowOnlinePayment: bundle.settings.allowOnlinePayment,
        upiId: bundle.settings.upiId,
        paymentNote: bundle.settings.paymentNote,
      });
      updateLocalSettings(res.settings);
      setFeedback(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Failed to update payment settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTax = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.updateTax({
        taxEnabled: bundle.settings.taxEnabled,
        taxLabel: bundle.settings.taxLabel,
        taxRate: Number(bundle.settings.taxRate),
        gstNumber: bundle.settings.gstNumber,
        invoiceFooter: bundle.settings.invoiceFooter,
      });
      updateLocalSettings(res.settings);
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update tax settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.updateNotifications({
        notifyOnOrder: bundle.settings.notifyOnOrder,
        notifyOnWaiterCall: bundle.settings.notifyOnWaiterCall,
        notifyOnReview: bundle.settings.notifyOnReview,
        notifyLowRatingAlert: bundle.settings.notifyLowRatingAlert,
      });
      updateLocalSettings(res.settings);
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update notification settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQrSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.updateQrSettings({
        qrShowRestaurantName: bundle.settings.qrShowRestaurantName,
        qrShowTableName: bundle.settings.qrShowTableName,
        qrFooterText: bundle.settings.qrFooterText,
        qrPrintSize: bundle.settings.qrPrintSize,
      });
      updateLocalSettings(res.settings);
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update QR settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePlanChange = async (
    subscriptionPlan: RestaurantSettingsRecord['subscriptionPlan'],
    billingCycle: RestaurantSettingsRecord['billingCycle']
  ) => {
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.updateSubscription({ subscriptionPlan, billingCycle });
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              settings: res.settings,
              billingRecords: [res.billingRecord, ...prev.billingRecords],
            }
          : prev
      );
      await refreshSession();
      setFeedback(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update subscription plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdminProDecision = async (recordId: string, action: 'APPROVE' | 'REJECT') => {
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.decideAdminProRequest(recordId, { action });
      setFeedback(res.message);
      const updatedList = await managementService.listAdminProRequests();
      setAdminProRequests(updatedList.requests);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update payment request.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitTicket = async (e: FormEvent) => {
    e.preventDefault();
    clearStatus();
    setSaving(true);
    try {
      const res = await managementService.submitSupportTicket(ticketForm);
      setBundle((prev) =>
        prev ? { ...prev, supportTickets: [res.ticket, ...prev.supportTickets] } : prev
      );
      setTicketForm({ subject: '', category: 'MENU_QR', message: '' });
      setFeedback(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Failed to submit support ticket.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--dinovo-navy)' }}>
          Settings
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
          Manage your restaurant profile, ordering mode, offers &amp; discounts, appearance, taxes,
          payments, and account preferences.
        </p>
      </div>

      {feedback && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(112, 123, 109, 0.16)',
            border: '1px solid var(--dinovo-powder-blue)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            backgroundColor: 'rgba(191, 137, 127, 0.22)',
            border: '1px solid rgba(191, 137, 127, 0.55)',
            color: 'var(--dinovo-navy)',
          }}
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className="lg:col-span-3 rounded-xl bg-[#FBF8EC] p-2 flex lg:flex-col gap-1 overflow-x-auto"
          style={{ border: '1px solid var(--dinovo-border)' }}
        >
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                clearStatus();
                setActiveTab(tab.id);
              }}
              className="shrink-0 text-left rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition flex items-center justify-between gap-2"
              style={{
                backgroundColor: activeTab === tab.id ? 'var(--dinovo-navy)' : 'transparent',
                color: activeTab === tab.id ? '#F7F2E0' : 'var(--dinovo-slate-blue)',
              }}
            >
              <span>{tab.label}</span>
              {tab.proOnly && !isPro && (
                <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#BF897F]/25 text-[#3A3D3A]">
                  Pro
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Restaurant Profile
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Restaurant Name</label>
                  <input
                    type="text"
                    required
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Restaurant Status</label>
                  <select
                    value={profile.status}
                    onChange={(e) =>
                      setProfile({ ...profile, status: e.target.value as 'DRAFT' | 'ACTIVE' })
                    }
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="ACTIVE">ACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Restaurant Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Address</label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  value={profile.description}
                  onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Restaurant Story (Shown in Customer About Restaurant)
                </label>
                <textarea
                  rows={3}
                  value={profile.story}
                  onChange={(e) => setProfile({ ...profile, story: e.target.value })}
                  placeholder="Share your café or restaurant story..."
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Weekday Hours</label>
                  <input
                    type="text"
                    value={profile.weekdaysHours}
                    onChange={(e) => setProfile({ ...profile, weekdaysHours: e.target.value })}
                    placeholder="e.g. 9:00 AM – 11:00 PM"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Weekend Hours</label>
                  <input
                    type="text"
                    value={profile.weekendsHours}
                    onChange={(e) => setProfile({ ...profile, weekendsHours: e.target.value })}
                    placeholder="e.g. 8:30 AM – 11:30 PM"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Instagram Link</label>
                  <input
                    type="url"
                    value={profile.instagramUrl}
                    onChange={(e) => setProfile({ ...profile, instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/..."
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Website Link</label>
                  <input
                    type="url"
                    value={profile.websiteUrl}
                    onChange={(e) => setProfile({ ...profile, websiteUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
              >
                {saving ? 'Saving...' : 'Save Restaurant Profile'}
              </button>
            </form>
          )}

          {activeTab === 'ordering-mode' && (
            <div
              className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              <div>
                <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Ordering Mode
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Your selection is stored in PostgreSQL. Switching between MANUAL and ONLINE does
                  not require regenerating table QR codes.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveOrderingMode('MANUAL')}
                  className="text-left rounded-xl p-5 cursor-pointer"
                  style={{
                    border:
                      orderingMode === 'MANUAL'
                        ? '2px solid var(--dinovo-navy)'
                        : '1px solid var(--dinovo-border)',
                    backgroundColor:
                      orderingMode === 'MANUAL' ? 'rgba(112, 123, 109, 0.14)' : '#FBF8EC',
                  }}
                >
                  <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    MANUAL — Digital Menu + Waiter Ordering
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    Customers browse your digital menu and order directly through waiters. No POS
                    or online checkout needed.
                  </p>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveOrderingMode('ONLINE')}
                  className="text-left rounded-xl p-5 cursor-pointer"
                  style={{
                    border:
                      orderingMode === 'ONLINE'
                        ? '2px solid var(--dinovo-navy)'
                        : '1px solid var(--dinovo-border)',
                    backgroundColor:
                      orderingMode === 'ONLINE' ? 'rgba(112, 123, 109, 0.14)' : '#FBF8EC',
                  }}
                >
                  <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    ONLINE — Digital Menu + Online Ordering
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    Customers add dishes to a cart, apply eligible coupons, view taxes, and submit
                    orders digitally.
                  </p>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'offers' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveOffer}
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                    {editingOfferId ? 'Edit Offer' : 'Create Offer & Coupon'}
                  </h2>
                  {editingOfferId && (
                    <button
                      type="button"
                      onClick={resetOfferForm}
                      className="text-xs underline cursor-pointer"
                      style={{ color: 'var(--dinovo-slate-blue)' }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Offer Title</label>
                    <input
                      type="text"
                      required
                      value={offerForm.title}
                      onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                      placeholder="e.g. Welcome 15% Off"
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Coupon Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={offerForm.couponCode}
                      onChange={(e) =>
                        setOfferForm({ ...offerForm, couponCode: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. WELCOME15"
                      className="w-full rounded-xl px-3 py-2 text-sm uppercase"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Discount Type</label>
                    <select
                      value={offerForm.discountType}
                      onChange={(e) =>
                        setOfferForm({
                          ...offerForm,
                          discountType: e.target.value as 'PERCENTAGE' | 'FIXED',
                        })
                      }
                      className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Value</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={offerForm.discountValue}
                      onChange={(e) =>
                        setOfferForm({ ...offerForm, discountValue: e.target.value })
                      }
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Min Order (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={offerForm.minOrderAmount}
                      onChange={(e) =>
                        setOfferForm({ ...offerForm, minOrderAmount: e.target.value })
                      }
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Max Cap (₹)</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={offerForm.maxDiscount}
                      onChange={(e) =>
                        setOfferForm({ ...offerForm, maxDiscount: e.target.value })
                      }
                      placeholder="Optional"
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Valid From (Optional)</label>
                    <input
                      type="date"
                      value={offerForm.startsAt}
                      onChange={(e) => setOfferForm({ ...offerForm, startsAt: e.target.value })}
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Valid Until (Optional)</label>
                    <input
                      type="date"
                      value={offerForm.endsAt}
                      onChange={(e) => setOfferForm({ ...offerForm, endsAt: e.target.value })}
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Description (Optional)</label>
                  <input
                    type="text"
                    value={offerForm.description}
                    onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                    placeholder="Valid on orders above ₹300"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offerForm.isActive}
                    onChange={(e) => setOfferForm({ ...offerForm, isActive: e.target.checked })}
                  />
                  <span>Offer is active</span>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                >
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : editingOfferId ? 'Update Offer' : 'Create Offer'}
                </button>
              </form>

              <div
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-3"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Configured Offers ({bundle?.offers.length ?? 0})
                </h3>
                {bundleLoading ? (
                  <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    Loading offers...
                  </p>
                ) : !bundle || bundle.offers.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    No offers created yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {bundle.offers.map((offer) => {
                      const isExpired = Boolean(
                        offer.endsAt && new Date(offer.endsAt).getTime() < Date.now()
                      );
                      return (
                        <div
                          key={offer.id}
                          className="rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                          style={{ border: '1px solid var(--dinovo-border)' }}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Tag className="h-3.5 w-3.5" style={{ color: 'var(--dinovo-navy)' }} />
                              <span className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                                {offer.title}
                              </span>
                              {offer.couponCode && (
                                <span
                                  className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                                  style={{
                                    backgroundColor: 'rgba(112, 123, 109, 0.16)',
                                    color: 'var(--dinovo-navy)',
                                  }}
                                >
                                  {offer.couponCode}
                                </span>
                              )}
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor:
                                    offer.isActive && !isExpired
                                      ? 'rgba(112, 123, 109, 0.16)'
                                      : 'rgba(191, 137, 127, 0.22)',
                                  color: offer.isActive && !isExpired ? '#707B6D' : 'var(--dinovo-navy)',
                                }}
                              >
                                {isExpired ? 'Expired' : offer.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                            <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                              {offer.discountType === 'PERCENTAGE'
                                ? `${offer.discountValue}% off`
                                : `₹${offer.discountValue} flat off`}
                              {offer.minOrderAmount > 0 ? ` · Min order ₹${offer.minOrderAmount}` : ''}
                              {offer.maxDiscount ? ` · Up to ₹${offer.maxDiscount}` : ''}
                              {` · Used ${offer.usageCount} time(s)`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleOffer(offer)}
                              className="rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer"
                              style={{ border: '1px solid var(--dinovo-border)' }}
                            >
                              {offer.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditOffer(offer)}
                              className="rounded-lg p-1.5 cursor-pointer"
                              style={{ border: '1px solid var(--dinovo-border)' }}
                              aria-label={`Edit ${offer.title}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteOffer(offer.id)}
                              className="rounded-lg p-1.5 cursor-pointer text-[#9E5D52]"
                              style={{ border: '1px solid var(--dinovo-border)' }}
                              aria-label={`Delete ${offer.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {isFounder && (
                <div
                  className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                  style={{ border: '1.5px solid #BF897F' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                        Pro Payment Approvals (Admin)
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        Verify incoming PhonePe UTR payments before activating Pro for a restaurant.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void managementService
                          .listAdminProRequests()
                          .then((r) => setAdminProRequests(r.requests))
                      }
                      className="rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
                    >
                      Refresh Requests
                    </button>
                  </div>

                  {adminProRequests.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      No Pro payment requests submitted yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {adminProRequests.map((reqItem) => {
                        const isPending = reqItem.status === 'PENDING_VERIFICATION';
                        return (
                          <div
                            key={reqItem.id}
                            className="rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            style={{ backgroundColor: 'var(--dinovo-surface)' }}
                          >
                            <div className="space-y-1">
                              <p className="font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                                {reqItem.restaurant.name} ({reqItem.restaurant.owner.email}) ·{' '}
                                {reqItem.amountLabel}
                              </p>
                              <p style={{ color: 'var(--dinovo-slate-blue)' }}>
                                {reqItem.description}
                              </p>
                              <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                                Submitted {new Date(reqItem.recordedAt).toLocaleString()} · Status:{' '}
                                <strong>{reqItem.status}</strong>
                              </p>
                            </div>

                            {isPending && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleAdminProDecision(reqItem.id, 'APPROVE')}
                                  className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                                >
                                  Accept &amp; Activate Pro
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleAdminProDecision(reqItem.id, 'REJECT')}
                                  className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  style={{
                                    border: '1px solid #BF897F',
                                    color: '#3A3D3A',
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
                </div>
              )}
            </div>
          )}

          {activeTab === 'payments' &&
            bundle &&
            (!isPro ? (
              <ProLockGate
                title="Payment & UPI Settings Require Dinovo Pro"
                description="Upgrade to Dinovo Pro to customize Pay-at-Counter vs Online Payment modes, configure your restaurant UPI VPA handle, and customize checkout payment instructions."
              />
            ) : (
              <form
                onSubmit={handleSavePayments}
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Payment Settings
              </h2>

              <div className="space-y-2.5">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.allowPayAtCounter}
                    onChange={(e) =>
                      updateLocalSettings({ allowPayAtCounter: e.target.checked })
                    }
                  />
                  <span>Enable Pay at Counter / Cash / Waiter Settlement</span>
                </label>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.allowOnlinePayment}
                    onChange={(e) =>
                      updateLocalSettings({ allowOnlinePayment: e.target.checked })
                    }
                  />
                  <span>Enable Online Payment option in Mode B Checkout</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  UPI / Payment Handle (Optional)
                </label>
                <input
                  type="text"
                  value={bundle.settings.upiId || ''}
                  onChange={(e) => updateLocalSettings({ upiId: e.target.value })}
                  placeholder="yourcafe@upi"
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Checkout Payment Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={bundle.settings.paymentNote || ''}
                  onChange={(e) => updateLocalSettings({ paymentNote: e.target.value })}
                  placeholder="UPI & cards accepted at the billing counter"
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
              >
                {saving ? 'Saving...' : 'Save Payment Settings'}
              </button>
              </form>
            ))}

          {activeTab === 'tax' &&
            bundle &&
            (!isPro ? (
              <ProLockGate
                title="Tax & GST Invoice Settings Require Dinovo Pro"
                description="Upgrade to Dinovo Pro to enable automatic GST / tax calculations on digital orders, set your GSTIN, and add custom invoice footer notes."
              />
            ) : (
              <form
                onSubmit={handleSaveTax}
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Tax &amp; Invoice Settings
              </h2>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={bundle.settings.taxEnabled}
                  onChange={(e) => updateLocalSettings({ taxEnabled: e.target.checked })}
                />
                <span>Apply tax to Mode B online orders</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Tax Label</label>
                  <input
                    type="text"
                    required
                    value={bundle.settings.taxLabel}
                    onChange={(e) => updateLocalSettings({ taxLabel: e.target.value })}
                    placeholder="GST"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Tax Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.01"
                    required
                    value={bundle.settings.taxRate}
                    onChange={(e) =>
                      updateLocalSettings({ taxRate: Number(e.target.value || 0) })
                    }
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">GSTIN / Tax ID</label>
                  <input
                    type="text"
                    value={bundle.settings.gstNumber || ''}
                    onChange={(e) => updateLocalSettings({ gstNumber: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Invoice Footer Note</label>
                <input
                  type="text"
                  value={bundle.settings.invoiceFooter || ''}
                  onChange={(e) => updateLocalSettings({ invoiceFooter: e.target.value })}
                  placeholder="Thank you for dining with us!"
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
              >
                {saving ? 'Saving...' : 'Save Tax Settings'}
              </button>
              </form>
            ))}

          {activeTab === 'notifications' &&
            bundle &&
            (!isPro ? (
              <ProLockGate
                title="Notification Controls Require Dinovo Pro"
                description="Upgrade to Dinovo Pro to configure real-time alerts for new digital orders, waiter call requests, guest reviews, and low-rating follow-up flags."
              />
            ) : (
              <form
                onSubmit={handleSaveNotifications}
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Notification Settings
              </h2>

              <div className="space-y-3 text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.notifyOnOrder}
                    onChange={(e) => updateLocalSettings({ notifyOnOrder: e.target.checked })}
                  />
                  <span>Alert on new Mode B online orders</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.notifyOnWaiterCall}
                    onChange={(e) =>
                      updateLocalSettings({ notifyOnWaiterCall: e.target.checked })
                    }
                  />
                  <span>Alert on table Call Waiter requests</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.notifyOnReview}
                    onChange={(e) => updateLocalSettings({ notifyOnReview: e.target.checked })}
                  />
                  <span>Notify when customers submit reviews &amp; feedback</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.notifyLowRatingAlert}
                    onChange={(e) =>
                      updateLocalSettings({ notifyLowRatingAlert: e.target.checked })
                    }
                  />
                  <span>Highlight ratings of 3 stars or below for quick follow-up</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
              >
                {saving ? 'Saving...' : 'Save Notifications'}
              </button>
              </form>
            ))}

          {activeTab === 'qr' && bundle && (
            <form
              onSubmit={handleSaveQrSettings}
              className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                QR Code Display &amp; Print Settings
              </h2>

              <div className="space-y-2.5 text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.qrShowRestaurantName}
                    onChange={(e) =>
                      updateLocalSettings({ qrShowRestaurantName: e.target.checked })
                    }
                  />
                  <span>Include restaurant name on printed QR tent cards</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundle.settings.qrShowTableName}
                    onChange={(e) =>
                      updateLocalSettings({ qrShowTableName: e.target.checked })
                    }
                  />
                  <span>Show table label cleanly beneath table QR codes</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">QR Card Footer Caption</label>
                  <input
                    type="text"
                    required
                    value={bundle.settings.qrFooterText}
                    onChange={(e) => updateLocalSettings({ qrFooterText: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Preferred Print Size</label>
                  <select
                    value={bundle.settings.qrPrintSize}
                    onChange={(e) =>
                      updateLocalSettings({
                        qrPrintSize: e.target.value as RestaurantSettingsRecord['qrPrintSize'],
                      })
                    }
                    className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  >
                    <option value="SMALL">Compact (Table Sticker)</option>
                    <option value="MEDIUM">Standard (Table Tent)</option>
                    <option value="LARGE">Poster / Standee</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
              >
                {saving ? 'Saving...' : 'Save QR Preferences'}
              </button>
            </form>
          )}

          {activeTab === 'subscription' && bundle && (
            <div className="space-y-6">
              <div
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      Subscription &amp; Billing
                    </h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Current Plan:{' '}
                      <strong>{bundle.settings.subscriptionPlan.replace('_', ' ')}</strong> · Status:{' '}
                      <strong>{bundle.settings.subscriptionStatus}</strong> · Cycle:{' '}
                      <strong>{bundle.settings.billingCycle}</strong>
                    </p>
                  </div>

                  <div className="flex gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--dinovo-surface)' }}>
                    {(['MONTHLY', 'ANNUAL'] as const).map((cycle) => (
                      <button
                        key={cycle}
                        type="button"
                        onClick={() => updateLocalSettings({ billingCycle: cycle })}
                        className="rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor:
                            bundle.settings.billingCycle === cycle
                              ? 'var(--dinovo-navy)'
                              : 'transparent',
                          color:
                            bundle.settings.billingCycle === cycle
                              ? '#F7F2E0'
                              : 'var(--dinovo-slate-blue)',
                        }}
                      >
                        {cycle}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Free Tier Card */}
                  <div
                    className="rounded-2xl p-5 flex flex-col justify-between gap-4"
                    style={{
                      border: !isPro
                        ? '2px solid var(--dinovo-navy)'
                        : '1px solid var(--dinovo-border)',
                      backgroundColor: !isPro ? 'rgba(112, 123, 109, 0.12)' : '#FBF8EC',
                    }}
                  >
                    <div>
                      <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                        Free
                      </p>
                      <p
                        className="text-xs font-semibold mt-1"
                        style={{ color: 'var(--dinovo-slate-blue)' }}
                      >
                        ₹0 · Core Dining Forever
                      </p>
                      <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        Menu &amp; categories, up to 8 table QRs + General QR, Manual &amp; Online
                        ordering, loyalty &amp; coupons, reviews, and staff records.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!isPro || saving}
                      onClick={() =>
                        handlePlanChange('FREE_TRIAL', bundle.settings.billingCycle)
                      }
                      className="w-full rounded-full px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: !isPro
                          ? 'var(--dinovo-surface)'
                          : 'var(--dinovo-navy)',
                        color: !isPro ? 'var(--dinovo-navy)' : '#FBF8EC',
                      }}
                    >
                      {!isPro ? 'Current Plan' : 'Switch to Free'}
                    </button>
                  </div>

                  {/* Pro Tier Card */}
                  <div
                    className="rounded-2xl p-5 flex flex-col justify-between gap-4"
                    style={{
                      border: isPro
                        ? '2px solid #BF897F'
                        : '1.5px solid #BF897F',
                      backgroundColor: isPro ? 'rgba(191, 137, 127, 0.12)' : '#FBF8EC',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                          Pro
                        </p>
                        <Sparkles className="h-4 w-4 text-[#BF897F]" />
                      </div>
                      <p
                        className="text-xs font-semibold mt-1"
                        style={{ color: '#BF897F' }}
                      >
                        {bundle.settings.billingCycle === 'ANNUAL'
                          ? `${PRO_PRICING.ANNUAL.label} ${PRO_PRICING.ANNUAL.suffix} · ${PRO_PRICING.ANNUAL.badge}`
                          : `${PRO_PRICING.MONTHLY.label} ${PRO_PRICING.MONTHLY.suffix}`}
                      </p>
                      <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        Unlimited table QRs, Tax &amp; UPI controls, full Customer Directory,
                        AI Business Analytics &amp; Briefs, notifications, and priority support.
                      </p>
                    </div>

                    {isPro ? (
                      <button
                        type="button"
                        onClick={() =>
                          handlePlanChange('PREMIUM', bundle.settings.billingCycle)
                        }
                        disabled={saving}
                        className="w-full rounded-full px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        style={{
                          backgroundColor: '#3A3D3A',
                          color: '#F7F2E0',
                        }}
                      >
                        Pro Active · Update Billing Cycle
                      </button>
                    ) : (
                      <Link
                        to="/dashboard/upgrade"
                        className="w-full rounded-full px-4 py-2.5 text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5"
                        style={{
                          backgroundColor: '#BF897F',
                          color: '#F7F2E0',
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {bundle.billingRecords.some(
                          (r) => r.plan === 'PREMIUM' && r.status === 'PENDING_VERIFICATION'
                        )
                          ? 'Payment Pending Verification'
                          : 'Upgrade to Pro'}
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-3"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Subscription &amp; Billing History
                </h3>
                {bundle.billingRecords.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                    No plan change events recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bundle.billingRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        style={{ backgroundColor: 'var(--dinovo-surface)' }}
                      >
                        <div>
                          <span className="font-semibold" style={{ color: 'var(--dinovo-navy)' }}>
                            {rec.description}
                          </span>
                          <span className="ml-2" style={{ color: 'var(--dinovo-slate-blue)' }}>
                            ({rec.amountLabel})
                          </span>
                        </div>
                        <span style={{ color: 'var(--dinovo-slate-blue)' }}>
                          {new Date(rec.recordedAt).toLocaleDateString()} · {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isFounder && (
                <div
                  className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                  style={{ border: '1.5px solid #BF897F' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                        Pro Payment Approvals (Admin)
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        Verify incoming PhonePe UTR payments before activating Pro for a restaurant.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void managementService
                          .listAdminProRequests()
                          .then((r) => setAdminProRequests(r.requests))
                      }
                      className="rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
                    >
                      Refresh Requests
                    </button>
                  </div>

                  {adminProRequests.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      No Pro payment requests submitted yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {adminProRequests.map((reqItem) => {
                        const isPending = reqItem.status === 'PENDING_VERIFICATION';
                        return (
                          <div
                            key={reqItem.id}
                            className="rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            style={{ backgroundColor: 'var(--dinovo-surface)' }}
                          >
                            <div className="space-y-1">
                              <p className="font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                                {reqItem.restaurant.name} ({reqItem.restaurant.owner.email}) ·{' '}
                                {reqItem.amountLabel}
                              </p>
                              <p style={{ color: 'var(--dinovo-slate-blue)' }}>
                                {reqItem.description}
                              </p>
                              <p className="text-[11px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                                Submitted {new Date(reqItem.recordedAt).toLocaleString()} · Status:{' '}
                                <strong>{reqItem.status}</strong>
                              </p>
                            </div>

                            {isPending && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleAdminProDecision(reqItem.id, 'APPROVE')}
                                  className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                                >
                                  Accept &amp; Activate Pro
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => void handleAdminProDecision(reqItem.id, 'REJECT')}
                                  className="rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  style={{
                                    border: '1px solid #BF897F',
                                    color: '#3A3D3A',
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
                </div>
              )}
            </div>
          )}

          {activeTab === 'account' && (
            <form
              onSubmit={handleSaveAccount}
              className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
              style={{ border: '1px solid var(--dinovo-border)' }}
            >
              <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                Security &amp; Account Settings
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={account.name}
                    onChange={(e) => setAccount({ ...account, name: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={account.email}
                    onChange={(e) => setAccount({ ...account, email: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={account.mobile}
                  onChange={(e) => setAccount({ ...account, mobile: e.target.value })}
                  className="w-full rounded-xl px-3 py-2 text-sm"
                  style={{ border: '1px solid var(--dinovo-border-strong)' }}
                />
              </div>

              <div
                className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4"
                style={{ borderTop: '1px solid var(--dinovo-border)' }}
              >
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Current Password (for password change)
                  </label>
                  <input
                    type="password"
                    value={account.currentPassword}
                    onChange={(e) => setAccount({ ...account, currentPassword: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">New Password</label>
                  <input
                    type="password"
                    value={account.newPassword}
                    onChange={(e) => setAccount({ ...account, newPassword: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
              >
                {saving ? 'Updating...' : 'Update Account'}
              </button>
            </form>
          )}

          {activeTab === 'support' && (
            <div className="space-y-6">
              <div
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-3"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <h2 className="text-base font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Quick Help &amp; FAQs
                </h2>
                <div className="space-y-2.5">
                  {HELP_FAQS.map((item) => (
                    <div
                      key={item.q}
                      className="rounded-xl p-3.5"
                      style={{ backgroundColor: 'var(--dinovo-surface)' }}
                    >
                      <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                        {item.q}
                      </p>
                      <p className="text-xs mt-1" style={{ color: 'var(--dinovo-slate-blue)' }}>
                        {item.a}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {!isPro ? (
                <ProLockGate
                  compact
                  title="Priority Support Tickets Require Dinovo Pro"
                  description="All Free restaurants have access to our setup guides above. Upgrade to Dinovo Pro to submit tracked priority support requests directly from your dashboard."
                />
              ) : (
              <form
                onSubmit={handleSubmitTicket}
                className="rounded-xl bg-[#FBF8EC] p-6 space-y-4"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <h3 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Report an Issue / Contact Support
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Subject</label>
                    <input
                      type="text"
                      required
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                      placeholder="Brief issue summary"
                      className="w-full rounded-xl px-3 py-2 text-sm"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Topic</label>
                    <select
                      value={ticketForm.category}
                      onChange={(e) =>
                        setTicketForm({
                          ...ticketForm,
                          category: e.target.value as typeof ticketForm.category,
                        })
                      }
                      className="w-full rounded-xl px-3 py-2 text-sm bg-[#FBF8EC]"
                      style={{ border: '1px solid var(--dinovo-border-strong)' }}
                    >
                      <option value="MENU_QR">Menu &amp; QR Codes</option>
                      <option value="ORDERING">Manual / Online Ordering</option>
                      <option value="OFFLINE">Offline Menu Sync</option>
                      <option value="LOYALTY">Customer Loyalty &amp; Reviews</option>
                      <option value="BILLING">Subscription &amp; Billing</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Details</label>
                  <textarea
                    rows={3}
                    required
                    value={ticketForm.message}
                    onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                    placeholder="Describe what happened..."
                    className="w-full rounded-xl px-3 py-2 text-sm"
                    style={{ border: '1px solid var(--dinovo-border-strong)' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--dinovo-navy)', color: '#F7F2E0' }}
                >
                  <Ticket className="h-4 w-4" />
                  {saving ? 'Submitting...' : 'Submit Support Request'}
                </button>

                {bundle && bundle.supportTickets.length > 0 && (
                  <div className="pt-3 space-y-2" style={{ borderTop: '1px solid var(--dinovo-border)' }}>
                    <p className="text-xs font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                      Recent Tickets
                    </p>
                    {bundle.supportTickets.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl px-3 py-2 text-xs flex items-center justify-between"
                        style={{ backgroundColor: 'var(--dinovo-surface)' }}
                      >
                        <span>
                          <strong>{t.subject}</strong> · {t.category}
                        </span>
                        <span className="font-semibold">{t.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
