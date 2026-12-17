import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Gamepad2,
  Gift,
  MessageSquarePlus,
  Receipt,
} from 'lucide-react';
import type {
  ConfirmedOrderResult,
  CustomerLoyaltyPortal,
} from '../../services/publicMenuService';

interface OrderConfirmedViewProps {
  restaurantName: string;
  order: ConfirmedOrderResult;
  loyaltyPortal: CustomerLoyaltyPortal | null;
  onReturnToMenu: () => void;
  onOpenReviews: () => void;
  onOpenLoyalty: () => void;
  onOpenGame: () => void;
  onOpenFilters: () => void;
}

function formatMoney(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

export function OrderConfirmedView({
  restaurantName,
  order,
  loyaltyPortal,
  onReturnToMenu,
  onOpenReviews,
  onOpenLoyalty,
  onOpenGame,
  onOpenFilters,
}: OrderConfirmedViewProps) {
  const totalItemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen pb-12" style={{ backgroundColor: '#F7F2E0', color: '#3A3D3A' }}>
      {/* Top Minimal Brand + Return Bar */}
      <div
        className="sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(247, 242, 224, 0.94)',
          borderBottom: '1px solid #DAC2B2',
        }}
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-logo text-[26px] sm:text-[30px] leading-none tracking-[0.06em] text-[#3A3D3A] shrink-0">
              DINOVO
            </span>
            <span className="h-4 w-px bg-[#DAC2B2] shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium truncate" style={{ color: '#707B6D' }}>
              {restaurantName}
            </span>
          </div>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="inline-flex items-center gap-1.5 min-h-[44px] rounded-full px-4 text-xs font-semibold cursor-pointer hover:bg-[#DAC2B2]/35 shrink-0"
            style={{
              backgroundColor: '#FBF8EC',
              border: '1px solid #DAC2B2',
              color: '#3A3D3A',
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Menu
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-5">
        {/* 1. Clean Hero Confirmation Card (No Progress Bars) */}
        <section
          className="rounded-3xl bg-[#FBF8EC] p-5 sm:p-7 shadow-[0_14px_34px_-22px_rgba(58,61,58,0.22)]"
          style={{ border: '1px solid #DAC2B2' }}
        >
          <div className="flex items-start gap-4 sm:gap-6">
            {/* Salmon Pink Arch Niche */}
            <div
              className="relative shrink-0 w-[68px] h-[84px] sm:w-[84px] sm:h-[104px] rounded-t-full p-1.5 flex items-end justify-center"
              style={{ border: '1.5px solid #DAC2B2', backgroundColor: '#F7F2E0' }}
              aria-hidden="true"
            >
              <div
                className="w-full h-full rounded-t-full flex items-center justify-center"
                style={{ background: 'linear-gradient(180deg, #CA968C 0%, #BF897F 100%)' }}
              >
                <CheckCircle2 className="h-7 w-7 sm:h-8 sm:w-8 text-[#F7F2E0]" />
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'rgba(112, 123, 109, 0.16)',
                    color: '#3A3D3A',
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: '#707B6D' }} />
                  {order.status}
                </span>
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-mono font-semibold"
                  style={{
                    backgroundColor: '#F7F2E0',
                    border: '1px solid #DAC2B2',
                    color: '#3A3D3A',
                  }}
                >
                  {order.orderRef}
                </span>
              </div>

              <h1 className="font-fraunces text-2xl sm:text-3xl font-semibold leading-tight text-[#3A3D3A]">
                Order Confirmed.{' '}
                <span className="italic font-normal" style={{ color: '#707B6D' }}>
                  Sit back &amp; relax.
                </span>
              </h1>

              <p
                className="text-xs sm:text-sm flex flex-wrap items-center gap-x-2.5 gap-y-1"
                style={{ color: '#707B6D' }}
              >
                <span>{order.tableName ? `Table: ${order.tableName}` : 'General Menu Order'}</span>
                <span>·</span>
                <span>
                  {order.paymentMethod === 'ONLINE' ? 'Online Payment' : 'Pay at Counter / Waiter'}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(order.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onReturnToMenu}
              className="flex-1 sm:flex-initial whitespace-nowrap inline-flex items-center justify-center gap-1.5 min-h-[46px] rounded-full px-4 sm:px-6 text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-90 shadow-sm"
              style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              Return to Menu
            </button>
            <button
              type="button"
              onClick={onOpenReviews}
              className="flex-1 sm:flex-initial whitespace-nowrap inline-flex items-center justify-center gap-1.5 min-h-[46px] rounded-full px-4 sm:px-5 text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[#DAC2B2]/35"
              style={{
                border: '1.5px solid #3A3D3A',
                color: '#3A3D3A',
              }}
            >
              <MessageSquarePlus className="h-4 w-4 shrink-0" />
              Leave a Review
            </button>
          </div>
        </section>

        {/* 2. Expanded Full-Width Order Summary Card */}
        <section
          className="rounded-3xl bg-[#FBF8EC] p-5 sm:p-7 space-y-4"
          style={{ border: '1px solid #DAC2B2' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-fraunces text-xl sm:text-2xl font-semibold flex items-center gap-2 text-[#3A3D3A]">
              <Receipt className="h-5 w-5" style={{ color: '#BF897F' }} />
              Order Summary
            </h2>
            <span
              className="rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: '#F7F2E0',
                border: '1px solid #DAC2B2',
                color: '#707B6D',
              }}
            >
              {totalItemCount} item{totalItemCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-2.5">
            {order.items.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
                style={{ backgroundColor: '#F7F2E0', border: '1px solid #DAC2B2' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-3.5 w-3.5 rounded-sm border flex items-center justify-center shrink-0"
                    style={{ borderColor: item.isVeg ? '#707B6D' : '#BF897F' }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: item.isVeg ? '#707B6D' : '#BF897F' }}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#3A3D3A] truncate">
                      {item.quantity} × {item.name}
                    </p>
                    <p className="text-xs" style={{ color: '#707B6D' }}>
                      ₹{formatMoney(item.unitPrice)} each
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#3A3D3A] shrink-0">
                  ₹{formatMoney(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div
            className="pt-4 space-y-2 text-xs sm:text-sm"
            style={{ borderTop: '1px solid #DAC2B2', color: '#707B6D' }}
          >
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-medium text-[#3A3D3A]">₹{formatMoney(order.subtotal)}</span>
            </div>
            {order.discountAmount !== undefined && order.discountAmount > 0 && (
              <div className="flex justify-between font-semibold" style={{ color: '#707B6D' }}>
                <span>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                <span>-₹{formatMoney(order.discountAmount)}</span>
              </div>
            )}
            {order.taxAmount !== undefined && order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span className="font-medium text-[#3A3D3A]">₹{formatMoney(order.taxAmount)}</span>
              </div>
            )}
            <div
              className="pt-2.5 flex justify-between items-center text-base sm:text-lg font-extrabold text-[#3A3D3A]"
              style={{ borderTop: '1px dashed #DAC2B2' }}
            >
              <span>Total Paid / Due</span>
              <span>₹{formatMoney(order.totalAmount)}</span>
            </div>
          </div>
        </section>

        {/* 3. Clean Interactive Options (Loyalty, Game, Camera Filters) */}
        <section className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider px-1" style={{ color: '#707B6D' }}>
            Explore While You Wait
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Loyalty Points Option */}
            <button
              type="button"
              onClick={onOpenLoyalty}
              className="landing-card-pop text-left rounded-3xl bg-[#FBF8EC] p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3 min-h-[68px] cursor-pointer"
              style={{ border: '1px solid #DAC2B2' }}
            >
              <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2.5 min-w-0">
                <span
                  className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(191, 137, 127, 0.22)', color: '#3A3D3A' }}
                >
                  <Gift className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-fraunces text-base font-semibold text-[#3A3D3A]">
                    Loyalty Points
                  </p>
                  <p className="text-xs mt-0.5 truncate" style={{ color: '#707B6D' }}>
                    {loyaltyPortal
                      ? `${loyaltyPortal.customer.loyaltyPoints} pts · ${loyaltyPortal.customer.guestCode}`
                      : 'Add mobile & earn rewards'}
                  </p>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold shrink-0"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                Open
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>

            {/* Dish Match Game Option */}
            <button
              type="button"
              onClick={onOpenGame}
              className="landing-card-pop text-left rounded-3xl bg-[#FBF8EC] p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3 min-h-[68px] cursor-pointer"
              style={{ border: '1px solid #DAC2B2' }}
            >
              <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2.5 min-w-0">
                <span
                  className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(112, 123, 109, 0.16)', color: '#3A3D3A' }}
                >
                  <Gamepad2 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-fraunces text-base font-semibold text-[#3A3D3A]">
                    Dish Match Game
                  </p>
                  <p className="text-xs mt-0.5 truncate" style={{ color: '#707B6D' }}>
                    Quick memory game at your table
                  </p>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold shrink-0"
                style={{ backgroundColor: '#BF897F', color: '#F7F2E0' }}
              >
                Play
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>

            {/* Camera Filters Option */}
            <button
              type="button"
              onClick={onOpenFilters}
              className="landing-card-pop text-left rounded-3xl bg-[#FBF8EC] p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3 min-h-[68px] cursor-pointer"
              style={{ border: '1px solid #DAC2B2' }}
            >
              <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2.5 min-w-0">
                <span
                  className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(218, 194, 178, 0.5)', color: '#3A3D3A' }}
                >
                  <Camera className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-fraunces text-base font-semibold text-[#3A3D3A]">
                    Camera Filters
                  </p>
                  <p className="text-xs mt-0.5 truncate" style={{ color: '#707B6D' }}>
                    Warm dining snaps &amp; stickers
                  </p>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold shrink-0"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                Try
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
