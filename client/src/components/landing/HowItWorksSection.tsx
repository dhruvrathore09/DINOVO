import { useState } from 'react';
import { QrCode, Sparkles, Store, UtensilsCrossed } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: Store,
    title: 'Register Your Restaurant',
    description: 'Set up your restaurant profile and choose your preferred service workflow.',
    detail: 'Manual Waiter or Online Mode',
  },
  {
    step: '02',
    icon: UtensilsCrossed,
    title: 'Add Categories & Dishes',
    description: 'Organize your menu items, descriptions, dietary indicators, and dish prices.',
    detail: 'Edit live without reprinting',
  },
  {
    step: '03',
    icon: QrCode,
    title: 'Print Your Table QRs',
    description: 'Generate dedicated QR table stands for every table without future reprints.',
    detail: '1 unique QR per table',
  },
  {
    step: '04',
    icon: Sparkles,
    title: 'Welcome Guests Seamlessly',
    description: 'Guests scan at the table and order with waiters or online, based on your mode.',
    detail: 'Zero app download needed',
  },
];

export function HowItWorksSection() {
  const [hoveredIndex, setHoveredIndex] = useState<number>(0);

  const handleCardMove = (e: React.MouseEvent<HTMLElement>, idx: number) => {
    setHoveredIndex(idx);
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--cx', `${Math.round(e.clientX - rect.left)}px`);
    e.currentTarget.style.setProperty('--cy', `${Math.round(e.clientY - rect.top)}px`);
  };

  return (
    <section
      id="how-it-works"
      className="py-16 sm:py-22 px-5 sm:px-8 lg:px-10"
      style={{ backgroundColor: '#F7F2E0' }}
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            From Paper Menus to{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Digital Calm.
            </span>
          </h2>
          <p className="text-sm sm:text-base" style={{ color: '#707B6D' }}>
            Four straightforward steps to bring your dining room onto Dinovo.
          </p>
        </div>

        {/* Four Tactile Step Cards */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            const isHighlighted = idx === hoveredIndex;
            return (
              <article
                key={item.step}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseMove={(e) => handleCardMove(e, idx)}
                className="landing-card-pop rounded-3xl p-6 flex flex-col justify-between gap-5 cursor-default"
                style={{
                  backgroundColor: '#FBF8EC',
                  border: isHighlighted ? '1px solid #BF897F' : '1px solid #DAC2B2',
                }}
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <span
                      className="feature-icon-box h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'rgba(112, 123, 109, 0.16)',
                        color: '#3A3D3A',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>

                    <span
                      className="font-fraunces text-sm italic font-semibold transition-colors"
                      style={{ color: isHighlighted ? '#BF897F' : '#707B6D' }}
                    >
                      Step {item.step}
                    </span>
                  </div>

                  <h3 className="font-fraunces text-lg sm:text-xl font-semibold text-[#3A3D3A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                    {item.description}
                  </p>
                </div>

                <p
                  className="relative z-10 pt-3 text-xs font-semibold transition-colors"
                  style={{
                    borderTop: '1px solid rgba(218, 194, 178, 0.7)',
                    color: isHighlighted ? '#3A3D3A' : '#707B6D',
                  }}
                >
                  {item.detail}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
