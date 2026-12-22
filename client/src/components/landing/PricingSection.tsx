import { ArrowRight, Check, Sparkles } from 'lucide-react';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

const PLAN_TIERS = [
  {
    name: 'Free',
    priceHeadline: 'Always Free Core Dining',
    description:
      'Run smart QR menus, manual or online ordering, guest loyalty, reviews, and staff teams from day one.',
    highlights: [
      'Menu & category manager with live stock toggles',
      'Up to 8 unique Table QRs + 1 General Restaurant QR',
      'Manual Waiter Mode & Online Cart ordering',
      'Offline PWA menu cache, Fun Zone & Guest Reviews',
      'Loyalty points, visit streaks, milestones & coupons',
      'Staff profiles & team role management',
    ],
    ctaLabel: 'Start Free',
    featured: false,
  },
  {
    name: 'Pro',
    priceHeadline: '₹499 / month · ₹4,790 / year',
    description:
      'Unlock unlimited table QRs, tax & UPI checkout controls, full guest directory, and AI business insights.',
    highlights: [
      'Unlimited Table QRs across all dining zones',
      'Tax / GST configuration & UPI payment settings',
      'Full Customer Directory & repeat-visit history',
      'AI Business Analytics (7d / 30d / 90d & peak hours)',
      'On-demand AI Performance Brief & recommendations',
      'Notification controls & priority support',
    ],
    ctaLabel: 'Get Started with Pro',
    featured: true,
  },
];

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--px', `${Math.round(e.clientX - rect.left)}px`);
    e.currentTarget.style.setProperty('--py', `${Math.round(e.clientY - rect.top)}px`);
  };

  return (
    <section
      id="pricing"
      className="py-16 sm:py-24 px-5 sm:px-8 lg:px-10"
      style={{
        backgroundColor: '#FBF8EC',
        borderTop: '1px solid #DAC2B2',
        borderBottom: '1px solid #DAC2B2',
      }}
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            Two Clear Plans,{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Built to Grow With You.
            </span>
          </h2>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#707B6D' }}>
            Start free with every essential dining-room tool, and upgrade to Pro for unlimited
            tables, checkout controls, and AI analytics.
          </p>
        </div>

        <div className="mt-12 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-7 items-stretch">
          {PLAN_TIERS.map((plan) => (
            <article
              key={plan.name}
              onMouseMove={handleCardMove}
              className="pricing-card rounded-[2rem] p-8 sm:p-9 flex flex-col justify-between cursor-default"
              style={{
                backgroundColor: '#F7F2E0',
                color: '#3A3D3A',
                border: plan.featured ? '1.5px solid #BF897F' : '1px solid #DAC2B2',
                boxShadow: plan.featured
                  ? '0 22px 44px -22px rgba(191, 137, 127, 0.35)'
                  : '0 14px 32px -22px rgba(58, 61, 58, 0.16)',
              }}
            >
              {/* Subtle Architectural Arch Accent on Pro Card */}
              {plan.featured && (
                <div
                  className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full"
                  style={{
                    border: '1px solid rgba(191, 137, 127, 0.28)',
                    background:
                      'radial-gradient(circle, rgba(191, 137, 127, 0.16) 0%, transparent 70%)',
                  }}
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-fraunces text-3xl sm:text-[2.1rem] font-semibold text-[#3A3D3A]">
                    {plan.name}
                  </h3>
                  {plan.featured && (
                    <Sparkles className="h-4 w-4 text-[#BF897F] shrink-0" aria-hidden="true" />
                  )}
                </div>

                <p
                  className="mt-3 text-sm leading-relaxed"
                  style={{ color: '#707B6D' }}
                >
                  {plan.description}
                </p>

                <div
                  className="mt-6 pb-5"
                  style={{
                    borderBottom: plan.featured
                      ? '1px solid rgba(191, 137, 127, 0.35)'
                      : '1px solid #DAC2B2',
                  }}
                >
                  <p
                    className="font-fraunces text-lg font-medium italic"
                    style={{ color: plan.featured ? '#BF897F' : '#3A3D3A' }}
                  >
                    {plan.priceHeadline}
                  </p>
                </div>

                <ul className="mt-6 space-y-3.5">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm">
                      <span
                        className="mt-0.5 h-5 w-5 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: plan.featured
                            ? 'rgba(191, 137, 127, 0.22)'
                            : 'rgba(112, 123, 109, 0.16)',
                        }}
                      >
                        <Check
                          className="h-3.5 w-3.5"
                          style={{ color: '#3A3D3A' }}
                        />
                      </span>
                      <span style={{ color: '#3A3D3A' }}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.name)}
                className="pricing-cta relative z-10 mt-9 w-full min-h-[48px] rounded-full px-6 text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: plan.featured ? '#BF897F' : '#3A3D3A',
                  color: '#F7F2E0',
                }}
              >
                <span>{plan.ctaLabel}</span>
                <ArrowRight className="pricing-cta-arrow h-4 w-4" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
