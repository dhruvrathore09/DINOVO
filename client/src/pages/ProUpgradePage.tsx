import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DinovoLogo } from '../components/DinovoLogo';
import { useAuth } from '../context/AuthContext';
import { isProRestaurant, PRO_HIGHLIGHTS, PRO_PRICING } from '../lib/plan';
import { ApiError } from '../services/api';
import { managementService, type BillingRecordItem } from '../services/managementService';

interface ProUpgradePageProps {
  standalone?: boolean;
}

export function ProUpgradePage({ standalone = false }: ProUpgradePageProps) {
  const { owner, restaurant, refreshSession } = useAuth();
  const isPro = isProRestaurant(restaurant);

  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [utrNumber, setUtrNumber] = useState('');
  const [payerUpiId, setPayerUpiId] = useState('');
  const [billingName, setBillingName] = useState(
    restaurant?.name || owner?.name || ''
  );
  const [gstin, setGstin] = useState('');

  const [latestRequest, setLatestRequest] = useState<BillingRecordItem | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const activePricing = PRO_PRICING[billingCycle];

  const loadPaymentStatus = async () => {
    if (!owner) return;
    setStatusLoading(true);
    try {
      const res = await managementService.getProPaymentStatus();
      setLatestRequest(res.latestRequest);
    } catch {
      // ignore if session hasn't stabilized
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    if (owner && !isPro) {
      void loadPaymentStatus();
    }
  }, [owner?.id, isPro]);

  useEffect(() => {
    if (!billingName && (restaurant?.name || owner?.name)) {
      setBillingName(restaurant?.name || owner?.name || '');
    }
  }, [restaurant?.name, owner?.name]);

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');

    const cleanBillingName = (billingName || restaurant?.name || owner?.name || '').trim();
    if (cleanBillingName.length < 2) {
      setError('Please enter your restaurant or billing name.');
      return;
    }

    const cleanUtr = utrNumber.replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9]{8,30}$/.test(cleanUtr)) {
      setError(
        'Enter the valid UTR / Transaction Reference ID from your PhonePe or UPI payment receipt (8–30 letters or digits).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await managementService.proCheckout({
        billingCycle,
        utrNumber: cleanUtr,
        payerUpiId: payerUpiId.trim() || null,
        billingName: cleanBillingName,
        gstin: gstin.trim() || null,
      });
      setLatestRequest(res.billingRecord);
      setFeedback(res.message);
      setUtrNumber('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.details?.[0]?.message || err.message
          : 'Unable to submit payment details. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshApproval = async () => {
    setError('');
    await Promise.all([refreshSession(), loadPaymentStatus()]);
  };

  const isPendingVerification = !isPro && latestRequest?.status === 'PENDING_VERIFICATION';
  const wasRejected = !isPro && latestRequest?.status === 'REJECTED';

  const content = (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider bg-[#BF897F]/20 text-[#3A3D3A]">
            <Sparkles className="h-3.5 w-3.5 text-[#BF897F]" />
            Dinovo Pro Plan
          </div>
          <h1
            className="font-fraunces text-2xl sm:text-4xl font-semibold"
            style={{ color: '#3A3D3A' }}
          >
            Upgrade to{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Complete Operations
            </span>
          </h1>
          <p className="text-xs sm:text-sm max-w-xl" style={{ color: '#707B6D' }}>
            Pay via our PhonePe UPI QR code and submit your UTR reference ID. Pro features unlock
            once your payment is verified and accepted.
          </p>
        </div>

        <Link
          to={owner ? '/dashboard' : '/'}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors hover:bg-[#DAC2B2]/35"
          style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {owner ? 'Back to Dashboard' : 'Back to Home'}
        </Link>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Plan Details & Cycle */}
        <div
          className="lg:col-span-5 rounded-3xl bg-[#FBF8EC] p-6 sm:p-7 space-y-6"
          style={{ border: '1px solid #DAC2B2' }}
        >
          <div className="space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#707B6D]">
              Choose Billing Cycle
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {(['MONTHLY', 'ANNUAL'] as const).map((cycle) => {
                const info = PRO_PRICING[cycle];
                const selected = billingCycle === cycle;
                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className="rounded-2xl p-3.5 text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: selected ? '#3A3D3A' : '#F7F2E0',
                      color: selected ? '#F7F2E0' : '#3A3D3A',
                      border: selected ? '1.5px solid #3A3D3A' : '1px solid #DAC2B2',
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">
                        {cycle === 'MONTHLY' ? 'Monthly' : 'Annual'}
                      </span>
                      {'badge' in info && (
                        <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-[#BF897F] text-[#F7F2E0]">
                          {info.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-lg font-bold font-fraunces">{info.label}</p>
                    <p
                      className="text-[11px]"
                      style={{ color: selected ? '#DAC2B2' : '#707B6D' }}
                    >
                      {info.suffix}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-xs" style={{ color: '#707B6D' }}>
              {activePricing.description}
            </p>
          </div>

          <div className="pt-5 space-y-3" style={{ borderTop: '1px solid #DAC2B2' }}>
            <p className="text-xs font-bold uppercase tracking-wider text-[#707B6D]">
              Unlocked After Payment Acceptance
            </p>
            <ul className="space-y-2.5">
              {PRO_HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-[#3A3D3A]">
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#BF897F]/20 text-[#3A3D3A]">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="rounded-2xl p-3.5 flex items-center gap-2.5 text-xs"
            style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2', color: '#707B6D' }}
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#707B6D]" />
            <span>
              No free bypass — accounts stay on the Free plan until your UPI payment is confirmed.
            </span>
          </div>
        </div>

        {/* Right: PhonePe QR + UTR Submission Panel */}
        <div
          className="lg:col-span-7 rounded-3xl bg-[#FBF8EC] p-6 sm:p-8"
          style={{
            border: '1.5px solid #BF897F',
            boxShadow: '0 22px 44px -26px rgba(58, 61, 58, 0.25)',
          }}
        >
          {isPro ? (
            <div className="space-y-6 py-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#707B6D]/18 text-[#3A3D3A]">
                <CheckCircle2 className="h-6 w-6 text-[#707B6D]" />
              </div>
              <div className="space-y-2">
                <span className="inline-block rounded-full px-3 py-1 text-[11px] font-semibold bg-[#707B6D]/18 text-[#3A3D3A]">
                  PRO ACTIVE
                </span>
                <h2 className="font-fraunces text-2xl font-semibold text-[#3A3D3A]">
                  You are on Dinovo Pro
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                  {restaurant?.name} has an active Dinovo Pro subscription with unlimited table QRs,
                  tax &amp; UPI controls, Customer Directory, and AI Business Analytics unlocked.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/dashboard/analytics"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                >
                  Open AI Analytics
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/dashboard/tables"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
                  style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
                >
                  Manage Unlimited Tables
                </Link>
                <Link
                  to="/dashboard/settings"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
                  style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
                >
                  Tax &amp; Payment Settings
                </Link>
              </div>
            </div>
          ) : !owner ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#707B6D]">
                  <Lock className="h-3.5 w-3.5 text-[#BF897F]" />
                  Step 1 of 2 · Connect Your Restaurant Account
                </div>
                <h2 className="font-fraunces text-2xl font-semibold text-[#3A3D3A]">
                  Sign in or register to submit your payment
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                  Sign in to link your PhonePe UPI payment directly to your restaurant before
                  submitting the UTR transaction reference number.
                </p>
              </div>

              <div
                className="rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <div
                  className="rounded-2xl overflow-hidden bg-black p-2 shrink-0"
                  style={{ width: '132px', height: '132px' }}
                >
                  <img
                    src="/dinovo-upi-qr.jpg"
                    alt="Dinovo PhonePe UPI QR Code"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="space-y-1 text-center sm:text-left">
                  <p className="text-xs font-semibold text-[#3A3D3A]">
                    Dinovo Pro ({billingCycle === 'MONTHLY' ? 'Monthly' : 'Annual'})
                  </p>
                  <p className="text-2xl font-bold font-fraunces text-[#3A3D3A]">
                    {activePricing.label}{' '}
                    <span className="text-xs font-normal text-[#707B6D]">{activePricing.suffix}</span>
                  </p>
                  <p className="text-[11px]" style={{ color: '#707B6D' }}>
                    Scan this PhonePe QR after signing in, then submit your 12-digit UTR for activation.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/login?next=/dashboard/upgrade"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-center"
                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                >
                  Sign In &amp; Pay {activePricing.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register?next=/dashboard/upgrade"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-center"
                  style={{ border: '1.5px solid #3A3D3A', color: '#3A3D3A' }}
                >
                  Create Restaurant Account
                </Link>
              </div>
            </div>
          ) : isPendingVerification ? (
            <div className="space-y-6 py-2">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#BF897F]/22 text-[#3A3D3A]">
                <Clock className="h-6 w-6 text-[#BF897F]" />
              </div>

              <div className="space-y-2">
                <span className="inline-block rounded-full px-3 py-1 text-[11px] font-semibold bg-[#BF897F]/22 text-[#3A3D3A]">
                  PENDING PAYMENT ACCEPTANCE
                </span>
                <h2 className="font-fraunces text-2xl font-semibold text-[#3A3D3A]">
                  Payment Verification Submitted
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                  {feedback ||
                    'We received your PhonePe payment reference. Your restaurant remains on the Free plan until our team verifies the incoming payment and accepts your upgrade.'}
                </p>
              </div>

              <div
                className="rounded-2xl p-4 space-y-2 text-xs"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: '#707B6D' }}>Restaurant</span>
                  <span className="font-semibold text-[#3A3D3A]">{restaurant?.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: '#707B6D' }}>Amount Submitted</span>
                  <span className="font-semibold text-[#3A3D3A]">{latestRequest.amountLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: '#707B6D' }}>Reference Details</span>
                  <span className="font-mono text-[11px] text-[#3A3D3A] text-right">
                    {latestRequest.description}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: '#707B6D' }}>Current Access</span>
                  <span className="font-semibold text-[#3A3D3A]">Free Plan (Locked until approved)</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={statusLoading}
                  onClick={() => void handleRefreshApproval()}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
                  {statusLoading ? 'Checking...' : 'Check Approval Status'}
                </button>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
                  style={{ border: '1px solid #DAC2B2', color: '#3A3D3A' }}
                >
                  Continue on Free Plan
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCheckoutSubmit} className="space-y-5">
              <div
                className="flex flex-wrap items-center justify-between gap-2 pb-4"
                style={{ borderBottom: '1px solid #DAC2B2' }}
              >
                <div>
                  <h2 className="font-fraunces text-xl font-semibold text-[#3A3D3A]">
                    Scan PhonePe QR &amp; Pay {activePricing.label}
                  </h2>
                  <p className="text-xs" style={{ color: '#707B6D' }}>
                    Upgrading <strong>{restaurant?.name}</strong> ({owner.email})
                  </p>
                </div>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold bg-[#F7F2E0] text-[#3A3D3A]"
                  style={{ border: '1px solid #DAC2B2' }}
                >
                  <QrCode className="h-3 w-3 text-[#707B6D]" />
                  Verified UPI Only
                </span>
              </div>

              {wasRejected && !error && (
                <div
                  role="alert"
                  className="rounded-xl px-4 py-3 text-xs font-medium"
                  style={{
                    backgroundColor: 'rgba(191, 137, 127, 0.22)',
                    border: '1px solid rgba(191, 137, 127, 0.55)',
                    color: '#3A3D3A',
                  }}
                >
                  Your previous payment submission could not be confirmed ({latestRequest?.description}).
                  Complete payment on the PhonePe QR below and submit your valid UTR reference ID.
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl px-4 py-3 text-xs font-medium"
                  style={{
                    backgroundColor: 'rgba(191, 137, 127, 0.22)',
                    border: '1px solid rgba(191, 137, 127, 0.55)',
                    color: '#3A3D3A',
                  }}
                >
                  {error}
                </div>
              )}

              {/* PhonePe QR Code Display */}
              <div
                className="rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <div
                  className="rounded-2xl overflow-hidden bg-black p-2.5 shrink-0 shadow-sm"
                  style={{ width: '176px', height: '176px', border: '1px solid #DAC2B2' }}
                >
                  <img
                    src="/dinovo-upi-qr.jpg"
                    alt="Scan PhonePe QR code to pay Dinovo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="space-y-2 text-xs text-[#3A3D3A]">
                  <p className="font-bold text-sm">How to complete your Pro payment:</p>
                  <ol className="list-decimal list-inside space-y-1 text-[#707B6D]">
                    <li>
                      Open <strong>PhonePe, Google Pay, Paytm, or BHIM</strong> and scan this QR code.
                    </li>
                    <li>
                      Pay{' '}
                      <strong className="text-[#3A3D3A]">
                        {activePricing.label} ({billingCycle === 'MONTHLY' ? 'Monthly' : 'Annual'})
                      </strong>
                      .
                    </li>
                    <li>
                      Copy the <strong>12-digit UTR / UPI Reference ID</strong> from your payment
                      receipt and submit it below.
                    </li>
                  </ol>
                  <p className="text-[11px] font-semibold text-[#BF897F]">
                    Important: Pro features remain locked until your payment is accepted.
                  </p>
                </div>
              </div>

              {/* UTR & Verification Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A3D3A] mb-1">
                    UTR / Transaction Reference ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                    placeholder="e.g. 432198765432"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#F7F2E0] font-mono uppercase"
                    style={{ border: '1px solid #DAC2B2' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A3D3A] mb-1">
                    Your Paying UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={payerUpiId}
                    onChange={(e) => setPayerUpiId(e.target.value)}
                    placeholder="yourname@okicici"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#F7F2E0]"
                    style={{ border: '1px solid #DAC2B2' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A3D3A] mb-1">
                    Restaurant / Billing Name
                  </label>
                  <input
                    type="text"
                    required
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value)}
                    placeholder="e.g. Saffron Courtyard"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#F7F2E0]"
                    style={{ border: '1px solid #DAC2B2' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A3D3A] mb-1">
                    GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#F7F2E0]"
                    style={{ border: '1px solid #DAC2B2' }}
                  />
                </div>
              </div>

              {/* Order Summary */}
              <div
                className="rounded-2xl p-4 space-y-2 text-xs"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <div className="flex items-center justify-between text-[#707B6D]">
                  <span>
                    Dinovo Pro ({billingCycle === 'MONTHLY' ? 'Monthly Plan' : 'Annual Plan'})
                  </span>
                  <span>{activePricing.label}</span>
                </div>
                <div
                  className="flex items-center justify-between pt-2 text-sm font-bold text-[#3A3D3A]"
                  style={{ borderTop: '1px solid #DAC2B2' }}
                >
                  <span>Total Payable via PhonePe QR</span>
                  <span>
                    {activePricing.label} {activePricing.suffix}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-60 transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                <Lock className="h-4 w-4 text-[#BF897F]" />
                {submitting
                  ? 'Submitting Payment Reference...'
                  : `Submit Payment Verification (${activePricing.label})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#F7F2E0' }}>
        <header
          className="h-16 px-5 sm:px-8 flex items-center justify-between sticky top-0 z-20"
          style={{
            backgroundColor: 'rgba(247, 242, 224, 0.94)',
            backdropFilter: 'blur(8px)',
            borderBottom: '1px solid #DAC2B2',
          }}
        >
          <Link to="/">
            <DinovoLogo variant="dark" size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            {owner ? (
              <Link
                to="/dashboard"
                className="rounded-full px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login?next=/dashboard/upgrade"
                  className="text-xs font-semibold px-3 py-2"
                  style={{ color: '#3A3D3A' }}
                >
                  Login
                </Link>
                <Link
                  to="/register?next=/dashboard/upgrade"
                  className="rounded-full px-4 py-2 text-xs font-semibold"
                  style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 py-8 sm:py-12">{content}</main>
      </div>
    );
  }

  return content;
}
