import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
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

  const exploreOptions = [
    {
      id: 'loyalty',
      icon: Gift,
      iconBg: 'rgba(191, 137, 127, 0.2)',
      title: 'Loyalty Points',
      subtitle: loyaltyPortal
        ? `${loyaltyPortal.customer.loyaltyPoints} pts · ${loyaltyPortal.customer.guestCode}`
        : 'Add mobile & earn rewards',
      actionLabel: 'Open',
      actionBg: '#3A3D3A',
      onClick: onOpenLoyalty,
    },
    {
      id: 'game',
      icon: Gamepad2,
      iconBg: 'rgba(112, 123, 109, 0.16)',
      title: 'Dish Match Game',
      subtitle: 'Quick memory game at your table',
      actionLabel: 'Play',
      actionBg: '#BF897F',
      onClick: onOpenGame,
    },
    {
      id: 'filters',
      icon: Camera,
      iconBg: 'rgba(218, 194, 178, 0.45)',
      title: 'Camera Filters',
      subtitle: 'Warm dining snaps & stickers',
      actionLabel: 'Try',
      actionBg: '#3A3D3A',
      onClick: onOpenFilters,
    },
  ];

  return (
    <div className="min-h-screen pb-12" style={{ backgroundColor: '#F7F2E0', color: '#3A3D3A' }}>
      {/* Top Minimal Brand Bar */}
      <div
        className="sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(247, 242, 224, 0.94)',
          borderBottom: '1px solid #DAC2B2',
        }}
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-logo text-[24px] sm:text-[28px] leading-none tracking-[0.06em] text-[#3A3D3A] shrink-0">
              DINOVO
            </span>
            <span className="h-3.5 w-px bg-[#DAC2B2] shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium truncate" style={{ color: '#707B6D' }}>
              {restaurantName}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-4 sm:space-y-5">
        {/* 1. Clean Editorial Confirmation Header */}
        <section
          className="relative overflow-hidden rounded-2xl bg-[#FBF8EC] p-4 sm:p-6"
          style={{
            border: '1px solid #DAC2B2',
            boxShadow: '0 10px 26px -22px rgba(58, 61, 58, 0.25)',
          }}
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(191, 137, 127, 0.18) 0%, transparent 72%)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'rgba(112, 123, 109, 0.16)',
                    color: '#3A3D3A',
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#707B6D]" />
                  {order.status}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-mono font-semibold"
                  style={{
                    backgroundColor: '#F7F2E0',
                    border: '1px solid #DAC2B2',
                    color: '#3A3D3A',
                  }}
                >
                  {order.orderRef}
                </span>
              </div>

              <span
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: '#BF897F', color: '#F7F2E0' }}
                aria-hidden="true"
              >
                <Check className="h-4.5 w-4.5 stroke-[2.5]" />
              </span>
            </div>

            <div>
              <h1 className="font-fraunces text-2xl sm:text-3xl font-semibold leading-tight text-[#3A3D3A]">
                Order Confirmed.{' '}
                <span className="italic font-normal" style={{ color: '#707B6D' }}>
                  Sit back &amp; relax.
                </span>
              </h1>
              <p
                className="mt-1.5 text-xs flex flex-wrap items-center gap-x-2 gap-y-1"
                style={{ color: '#707B6D' }}
              >
                <span>{order.tableName ? `Table: ${order.tableName}` : 'General Menu'}</span>
                <span>·</span>
                <span>{order.paymentMethod === 'ONLINE' ? 'Online Payment' : 'Pay at Counter'}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Clock className="h-3 w-3" />
                  {new Date(order.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onReturnToMenu}
                className="whitespace-nowrap inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-full px-3 text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-90"
                style={{ backgroundColor: '#3A3D3A', color: '#F7F2E0' }}
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                Back to Menu
              </button>
              <button
                type="button"
                onClick={onOpenReviews}
                className="whitespace-nowrap inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-full px-3 text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[#DAC2B2]/35"
                style={{
                  backgroundColor: '#F7F2E0',
                  border: '1px solid #DAC2B2',
                  color: '#3A3D3A',
                }}
              >
                <MessageSquarePlus className="h-3.5 w-3.5 shrink-0 text-[#BF897F]" />
                Leave a Review
              </button>
            </div>
          </div>
        </section>

        {/* 2. Sleek Receipt-Style Order Summary */}
        <section
          className="rounded-2xl bg-[#FBF8EC] p-4 sm:p-6 space-y-3"
          style={{ border: '1px solid #DAC2B2' }}
        >
          <div className="flex items-center justify-between gap-2 pb-3" style={{ borderBottom: '1px solid rgba(218, 194, 178, 0.7)' }}>
            <h2 className="font-fraunces text-lg sm:text-xl font-semibold flex items-center gap-2 text-[#3A3D3A] whitespace-nowrap">
              <Receipt className="h-4 w-4 shrink-0 text-[#BF897F]" />
              Order Summary
            </h2>
            <span
              className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: '#F7F2E0',
                border: '1px solid #DAC2B2',
                color: '#707B6D',
              }}
            >
              {totalItemCount} item{totalItemCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="divide-y" style={{ borderColor: 'rgba(218, 194, 178, 0.55)' }}>
            {order.items.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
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
                    <p className="text-[11px]" style={{ color: '#707B6D' }}>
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
            className="pt-3 space-y-1.5 text-xs sm:text-sm"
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
              className="pt-2.5 flex justify-between items-center text-base font-extrabold text-[#3A3D3A]"
              style={{ borderTop: '1px dashed #DAC2B2' }}
            >
              <span>Total Paid / Due</span>
              <span>₹{formatMoney(order.totalAmount)}</span>
            </div>
          </div>
        </section>

        {/* 3. Unified Explore Options Card */}
        <section className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider px-1" style={{ color: '#707B6D' }}>
            Explore While You Wait
          </p>

          <div
            className="rounded-2xl bg-[#FBF8EC] overflow-hidden divide-y sm:divide-y-0 sm:grid sm:grid-cols-3 sm:divide-x"
            style={{ border: '1px solid #DAC2B2', borderColor: 'rgba(218, 194, 178, 0.65)' }}
          >
            {exploreOptions.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={opt.onClick}
                  className="w-full text-left px-4 py-3.5 sm:p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3 hover:bg-[#F7F2E0]/70 cursor-pointer transition-colors"
                  style={{ borderColor: 'rgba(218, 194, 178, 0.65)' }}
                >
                  <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 min-w-0">
                    <span
                      className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: opt.iconBg, color: '#3A3D3A' }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#3A3D3A] whitespace-nowrap">
                        {opt.title}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: '#707B6D' }}>
                        {opt.subtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold shrink-0 whitespace-nowrap"
                    style={{ backgroundColor: opt.actionBg, color: '#F7F2E0' }}
                  >
                    {opt.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
