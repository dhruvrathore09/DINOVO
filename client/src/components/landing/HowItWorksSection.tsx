import { HOW_IT_WORKS_STEPS } from '../../data/landingData';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(135, 167, 208, 0.22)',
              color: 'var(--dinovo-navy)',
            }}
          >
            How It Works
          </span>
          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Get Your Restaurant Digitally Ready in Simple Steps.
          </h2>
        </div>

        <div className="mt-12 relative">
          {/* Desktop connector line */}
          <div
            className="hidden lg:block absolute top-8 left-12 right-12 h-0.5"
            style={{ backgroundColor: 'rgba(135, 167, 208, 0.4)' }}
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl p-6 bg-white"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div
                  className="relative z-10 h-11 w-11 rounded-xl flex items-center justify-center text-sm font-extrabold mb-5"
                  style={{
                    backgroundColor: 'var(--dinovo-navy)',
                    color: 'var(--dinovo-powder-blue)',
                  }}
                >
                  {item.step}
                </div>
                <h3 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  {item.title}
                </h3>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: 'var(--dinovo-slate-blue)' }}
                >
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
