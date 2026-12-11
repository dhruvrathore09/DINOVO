import { Check } from 'lucide-react';
import { PRICING_PLANS } from '../../data/landingData';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  return (
    <section id="pricing" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(226, 202, 216, 0.5)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Flexible Plans
          </span>
          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Simple Plans for Every Restaurant.
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Plans are configurable so restaurants only pay for the capabilities they need. Final
            subscription pricing will be published at launch.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {PRICING_PLANS.map((plan) => (
            <div
              key={plan.code}
              className="dinovo-card-hover rounded-3xl p-7 flex flex-col justify-between"
              style={{
                backgroundColor: plan.featured ? 'var(--dinovo-navy)' : 'var(--dinovo-surface)',
                color: plan.featured ? '#FFFFFF' : 'var(--dinovo-navy)',
                border: plan.featured
                  ? '1px solid var(--dinovo-navy)'
                  : '1px solid var(--dinovo-border)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  {plan.featured && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: 'var(--dinovo-mauve)',
                        color: '#FFFFFF',
                      }}
                    >
                      Popular Tier
                    </span>
                  )}
                </div>

                <p
                  className="mt-2 text-sm"
                  style={{
                    color: plan.featured ? 'rgba(255,255,255,0.8)' : 'var(--dinovo-slate-blue)',
                  }}
                >
                  {plan.subtitle}
                </p>

                <div
                  className="mt-6 pb-5"
                  style={{
                    borderBottom: plan.featured
                      ? '1px solid rgba(255,255,255,0.16)'
                      : '1px solid var(--dinovo-border)',
                  }}
                >
                  <p
                    className="text-lg font-extrabold"
                    style={{
                      color: plan.featured
                        ? 'var(--dinovo-powder-blue)'
                        : 'var(--dinovo-navy)',
                    }}
                  >
                    {plan.pricePlaceholder}
                  </p>
                  <p
                    className="text-xs mt-0.5"
                    style={{
                      color: plan.featured ? 'var(--dinovo-soft-pink)' : 'var(--dinovo-slate-blue)',
                    }}
                  >
                    System-configurable tier
                  </p>
                </div>

                <ul className="mt-5 space-y-3">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm">
                      <Check
                        className="h-4 w-4 shrink-0 mt-0.5"
                        style={{
                          color: plan.featured
                            ? 'var(--dinovo-powder-blue)'
                            : 'var(--dinovo-mauve)',
                        }}
                      />
                      <span
                        style={{
                          color: plan.featured
                            ? 'rgba(255,255,255,0.9)'
                            : 'var(--dinovo-slate-blue)',
                        }}
                      >
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.name)}
                className="mt-8 w-full rounded-xl px-4 py-3 text-sm font-bold cursor-pointer"
                style={{
                  backgroundColor: plan.featured
                    ? 'var(--dinovo-powder-blue)'
                    : 'var(--dinovo-navy)',
                  color: plan.featured ? 'var(--dinovo-navy)' : '#FFFFFF',
                }}
              >
                {plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
