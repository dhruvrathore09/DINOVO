import { Check } from 'lucide-react';
import { WHY_DINOVO_POINTS } from '../../data/landingData';

export function WhyDinovoSection() {
  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 space-y-4">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(135, 167, 208, 0.22)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Why Choose Dinovo?
          </span>

          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Designed Around the Way Restaurants Actually Work.
          </h2>

          <p className="text-base leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Most restaurant software forces you to buy expensive POS terminals or abandon personal
            waiter service. Dinovo adapts to your dining floor—not the other way around.
          </p>

          <div
            className="rounded-2xl p-5 mt-4"
            style={{
              backgroundColor: 'var(--dinovo-slate-blue)',
              color: '#FFFFFF',
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dinovo-soft-pink)' }}>
              Zero Forced Hardware
            </p>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
              Start with digital QR menus and waiter ordering on day one. Enable online ordering,
              loyalty rewards, and team roles only if and when your restaurant needs them.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {WHY_DINOVO_POINTS.map((point) => (
            <div
              key={point}
              className="rounded-2xl p-4 flex items-start gap-3"
              style={{
                backgroundColor: 'var(--dinovo-surface)',
                border: '1px solid var(--dinovo-border)',
              }}
            >
              <span
                className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: 'rgba(226, 202, 216, 0.6)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
              <p className="text-sm font-medium leading-snug" style={{ color: 'var(--dinovo-navy)' }}>
                {point}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
