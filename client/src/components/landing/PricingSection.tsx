import { Check } from 'lucide-react';

interface PricingSectionProps {
  onSelectPlan: (planName: string) => void;
}

const PLAN_TIERS = [
  {
    name: 'Starter Trial',
    badge: 'Placeholder Tier',
    description: 'Explore Dinovo digital menus and table QR stands for your dining room.',
    highlights: [
      'Digital QR menu setup',
      'Manual Waiter Ordering mode',
      'Sample table QR generation',
    ],
    featured: false,
  },
  {
    name: 'Standard',
    badge: 'Placeholder Tier',
    description: 'Designed for cafés and restaurants managing daily menus and feedback.',
    highlights: [
      'Full menu & category management',
      'Unique QR codes for every table',
      'Customer reviews & loyalty tools',
    ],
    featured: true,
  },
  {
    name: 'Pro',
    badge: 'Placeholder Tier',
    description: 'Complete operations with online ordering, staff roles, and insights.',
    highlights: [
      'Online Ordering & table cart',
      'Staff permissions & controls',
      'AI-powered business insights',
    ],
    featured: false,
  },
];

export function PricingSection({ onSelectPlan }: PricingSectionProps) {
  return (
    <section
      id="pricing"
      className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: '#FBF8EC',
        borderTop: '1px solid #DAC2B2',
        borderBottom: '1px solid #DAC2B2',
      }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide"
            style={{
              backgroundColor: 'rgba(112, 123, 109, 0.16)',
              color: '#3A3D3A',
              border: '1px solid rgba(112, 123, 109, 0.35)',
            }}
          >
            Pricing
          </span>
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            Flexible Plans,{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Launching Soon.
            </span>
          </h2>
          <p className="text-sm sm:text-base" style={{ color: '#707B6D' }}>
            Placeholder plan structure. Final pricing details will be shared when public plans go
            live.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLAN_TIERS.map((plan) => (
            <div
              key={plan.name}
              className="landing-card-pop rounded-3xl p-7 flex flex-col justify-between"
              style={{
                backgroundColor: plan.featured ? '#3A3D3A' : '#F7F2E0',
                color: plan.featured ? '#F7F2E0' : '#3A3D3A',
                border: plan.featured ? '1px solid #3A3D3A' : '1px solid #DAC2B2',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-fraunces text-2xl font-semibold">{plan.name}</h3>
                  <span
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor: plan.featured
                        ? 'rgba(191, 137, 127, 0.28)'
                        : 'rgba(218, 194, 178, 0.5)',
                      color: plan.featured ? '#F7F2E0' : '#3A3D3A',
                    }}
                  >
                    {plan.badge}
                  </span>
                </div>

                <p
                  className="mt-3 text-sm leading-relaxed"
                  style={{ color: plan.featured ? 'rgba(247, 242, 224, 0.82)' : '#707B6D' }}
                >
                  {plan.description}
                </p>

                <div
                  className="mt-5 pb-4"
                  style={{
                    borderBottom: plan.featured
                      ? '1px solid rgba(218, 194, 178, 0.25)'
                      : '1px solid #DAC2B2',
                  }}
                >
                  <p className="font-fraunces text-lg font-medium">Pricing announced at launch</p>
                </div>

                <ul className="mt-5 space-y-3">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm">
                      <Check
                        className="h-4 w-4 shrink-0 mt-0.5"
                        style={{ color: plan.featured ? '#BF897F' : '#707B6D' }}
                      />
                      <span
                        style={{
                          color: plan.featured ? 'rgba(247, 242, 224, 0.92)' : '#3A3D3A',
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
                className="mt-8 w-full min-h-[46px] rounded-full px-5 text-sm font-semibold cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: plan.featured ? '#F7F2E0' : '#3A3D3A',
                  color: plan.featured ? '#3A3D3A' : '#F7F2E0',
                }}
              >
                Get Started
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
