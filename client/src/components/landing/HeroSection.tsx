import { ArrowRight, QrCode, Search, Sparkles, Utensils, Wifi } from 'lucide-react';
import { DishThumbnail } from './DishThumbnail';

interface HeroSectionProps {
  onGetStarted: () => void;
}

export function HeroSection({ onGetStarted }: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative overflow-hidden py-14 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: 'var(--dinovo-navy)',
        color: 'var(--dinovo-white)',
      }}
    >
      {/* Subtle palette-matched ambient accents */}
      <div
        className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: 'var(--dinovo-mauve)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: 'var(--dinovo-powder-blue)' }}
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-6 space-y-6">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(226, 202, 216, 0.14)',
              border: '1px solid rgba(226, 202, 216, 0.3)',
              color: 'var(--dinovo-soft-pink)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--dinovo-mauve)' }} />
            Restaurant &amp; Café Operating Platform
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-white">
            Smarter Restaurants.{' '}
            <span className="block" style={{ color: 'var(--dinovo-powder-blue)' }}>
              Better Experiences.
            </span>
          </h1>

          <p
            className="text-base sm:text-lg leading-relaxed max-w-xl"
            style={{ color: 'rgba(255, 255, 255, 0.84)' }}
          >
            Manage your restaurant digitally with smart QR menus, flexible ordering, customer
            engagement and AI-powered insights — all in one platform.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold cursor-pointer shadow-lg hover:brightness-105"
              style={{
                backgroundColor: 'var(--dinovo-powder-blue)',
                color: 'var(--dinovo-navy)',
              }}
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold hover:bg-white/10"
              style={{
                border: '1px solid rgba(135, 167, 208, 0.45)',
                color: 'var(--dinovo-white)',
              }}
            >
              Explore Features
            </a>
          </div>

          <p
            className="text-xs sm:text-sm font-medium pt-1"
            style={{ color: 'var(--dinovo-soft-pink)' }}
          >
            Built for traditional restaurants and modern dining experiences.
          </p>
        </div>

        {/* Right Realistic Software Showcase Mockups */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          {/* Desktop Owner Dashboard Mockup */}
          <div
            className="sm:col-span-7 rounded-2xl bg-white p-4 sm:p-5 shadow-2xl"
            style={{
              color: 'var(--dinovo-navy)',
              border: '1px solid rgba(135, 167, 208, 0.35)',
            }}
          >
            {/* Mockup Window Header */}
            <div
              className="flex items-center justify-between gap-2 pb-3 mb-4"
              style={{ borderBottom: '1px solid var(--dinovo-border)' }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--dinovo-mauve)' }} />
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--dinovo-powder-blue)' }} />
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--dinovo-slate-blue)' }} />
                <span className="ml-1.5 text-xs font-bold truncate" style={{ color: 'var(--dinovo-navy)' }}>
                  Owner Dashboard
                </span>
              </div>
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: 'rgba(226, 202, 216, 0.45)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                Sample UI
              </span>
            </div>

            {/* Dashboard Stats Row */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div
                className="rounded-xl p-2.5"
                style={{ backgroundColor: 'var(--dinovo-surface)' }}
              >
                <p className="text-[10px] font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Menu Items
                </p>
                <p className="text-base font-bold mt-0.5">42</p>
              </div>
              <div
                className="rounded-xl p-2.5"
                style={{ backgroundColor: 'var(--dinovo-surface)' }}
              >
                <p className="text-[10px] font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Table QRs
                </p>
                <p className="text-base font-bold mt-0.5">16</p>
              </div>
              <div
                className="rounded-xl p-2.5"
                style={{ backgroundColor: 'rgba(226, 202, 216, 0.35)' }}
              >
                <p className="text-[10px] font-medium" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  Mode
                </p>
                <p className="text-[11px] font-bold mt-1 leading-tight">Manual / Online</p>
              </div>
            </div>

            {/* Sample Table & Menu Management Rows */}
            <div className="space-y-2">
              <div
                className="rounded-xl p-2.5 flex items-center justify-between gap-2"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <DishThumbnail dishKey="paneer-tikka" alt="Smoked Paneer Tikka" size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">Smoked Paneer Tikka</p>
                    <p className="text-[10px]" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Starters · Available
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold shrink-0">₹260</span>
              </div>

              <div
                className="rounded-xl p-2.5 flex items-center justify-between gap-2"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'rgba(135, 167, 208, 0.25)',
                      color: 'var(--dinovo-navy)',
                    }}
                  >
                    <QrCode className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">Table 04 — Unique QR</p>
                    <p className="text-[10px] truncate" style={{ color: 'var(--dinovo-slate-blue)' }}>
                      Auto-identifies table
                    </p>
                  </div>
                </div>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0"
                  style={{
                    backgroundColor: 'rgba(135, 167, 208, 0.28)',
                    color: 'var(--dinovo-navy)',
                  }}
                >
                  Active
                </span>
              </div>
            </div>
          </div>

          {/* Smartphone Customer Menu Mockup */}
          <div
            className="sm:col-span-5 sm:translate-y-4 rounded-2xl bg-white p-3.5 shadow-2xl"
            style={{
              color: 'var(--dinovo-navy)',
              border: '2px solid var(--dinovo-charcoal-navy)',
            }}
          >
            <div className="flex items-center justify-between pb-2 mb-2.5" style={{ borderBottom: '1px solid var(--dinovo-border)' }}>
              <div>
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-[9px] font-bold"
                  style={{
                    backgroundColor: 'var(--dinovo-navy)',
                    color: 'var(--dinovo-white)',
                  }}
                >
                  Table 4 Detected
                </span>
                <p className="text-xs font-bold mt-1">Saffron Courtyard</p>
              </div>
              <span
                className="inline-flex items-center gap-1 text-[10px] font-medium"
                style={{ color: 'var(--dinovo-slate-blue)' }}
              >
                <Wifi className="h-3 w-3" />
                Synced
              </span>
            </div>

            <div
              className="rounded-lg px-2.5 py-1.5 mb-2.5 flex items-center gap-1.5 text-[10px]"
              style={{
                backgroundColor: 'var(--dinovo-surface)',
                color: 'var(--dinovo-slate-blue)',
              }}
            >
              <Search className="h-3 w-3 shrink-0" />
              Search starters, chai...
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <DishThumbnail dishKey="dal-makhani" alt="Slow-Simmered Dal Makhani" size="sm" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold truncate">Dal Makhani</p>
                    <p className="text-[10px] font-bold">₹290</p>
                  </div>
                </div>
                <Utensils className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--dinovo-mauve)' }} />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <DishThumbnail dishKey="masala-chai" alt="Kadak Masala Chai" size="sm" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold truncate">Kadak Masala Chai</p>
                    <p className="text-[10px] font-bold">₹80</p>
                  </div>
                </div>
                <span
                  className="rounded-md px-1.5 py-0.5 text-[9px] font-semibold shrink-0"
                  style={{
                    backgroundColor: 'rgba(193, 141, 180, 0.25)',
                    color: 'var(--dinovo-navy)',
                  }}
                >
                  Popular
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
