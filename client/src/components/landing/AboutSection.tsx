import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { scrollToLandingSection } from './Navbar';

const PRINCIPLES = [
  {
    icon: HeartHandshake,
    title: 'Hospitality First, Software Second',
    description:
      'Designed so traditional dining rooms keep personal waiter warmth while gaining modern QR convenience without extra counter hardware.',
    useSalmon: false,
  },
  {
    icon: ShieldCheck,
    title: 'Honest Numbers, Zero Guesswork',
    description:
      'Every order count, loyalty streak, and AI insight comes directly from your real restaurant records—never fabricated metrics.',
    useSalmon: true,
  },
  {
    icon: Sparkles,
    title: 'Fast for Guests, Calm for Teams',
    description:
      'Diners open menus in seconds with offline access and zero app downloads, while owners update dishes or tables in a few clicks.',
    useSalmon: false,
  },
];

export function AboutSection() {
  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--cx', `${Math.round(e.clientX - rect.left)}px`);
    e.currentTarget.style.setProperty('--cy', `${Math.round(e.clientY - rect.top)}px`);
  };

  return (
    <section
      id="about-us"
      className="py-16 sm:py-24 px-5 sm:px-8 lg:px-10"
      style={{ backgroundColor: '#F7F2E0' }}
    >
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: Brand Mission & Closing Action */}
        <div className="lg:col-span-6 space-y-6">
          <h2 className="font-fraunces text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-tight text-[#3A3D3A]">
            Built for Warm Hospitality,{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Not Complex Software.
            </span>
          </h2>

          <div className="space-y-4 text-sm sm:text-base leading-relaxed" style={{ color: '#707B6D' }}>
            <p>
              Independent cafés, neighborhood kitchens, and family restaurants shouldn&apos;t have
              to pay for bulky hardware, reprint menus every season, or push guests to download an
              app just to deliver a modern table experience.
            </p>
            <p>
              We created Dinovo to bring smart QR menus, flexible waiter or online ordering, guest
              rewards, and grounded insights together in one calm workspace—so your team can focus
              on great food and genuine service.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/register"
              className="pricing-cta inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full text-sm font-semibold shadow-md hover:opacity-90"
              style={{
                backgroundColor: '#3A3D3A',
                color: '#F7F2E0',
              }}
            >
              <span>Create Free Account</span>
              <ArrowRight className="pricing-cta-arrow h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => scrollToLandingSection('product-demo')}
              className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full text-sm font-semibold cursor-pointer hover:bg-[#DAC2B2]/35"
              style={{
                border: '1.5px solid #3A3D3A',
                color: '#3A3D3A',
              }}
            >
              Try Product Demo
            </button>
          </div>
        </div>

        {/* Right: 3 Clean Principle Cards with Shared Tactile Hover Effects */}
        <div className="lg:col-span-6 space-y-4">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                onMouseMove={handleCardMove}
                className="landing-card-pop rounded-3xl p-6 flex items-start gap-4 cursor-default"
                style={{
                  backgroundColor: '#FBF8EC',
                  border: '1px solid #DAC2B2',
                }}
              >
                <span
                  className="feature-icon-box relative z-10 h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: item.useSalmon
                      ? 'rgba(191, 137, 127, 0.22)'
                      : 'rgba(112, 123, 109, 0.16)',
                    color: '#3A3D3A',
                  }}
                >
                  <Icon className="h-5 w-5" />
                </span>

                <div className="relative z-10 min-w-0">
                  <h3 className="font-fraunces text-lg sm:text-xl font-semibold text-[#3A3D3A]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: '#707B6D' }}>
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
