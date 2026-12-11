import { ArrowRight } from 'lucide-react';

interface FinalCTAProps {
  onGetStarted: () => void;
}

export function FinalCTA({ onGetStarted }: FinalCTAProps) {
  return (
    <section
      className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
      style={{ backgroundColor: 'var(--dinovo-navy)', color: '#FFFFFF' }}
    >
      <div
        className="pointer-events-none absolute -top-20 right-10 h-64 w-64 rounded-full opacity-25 blur-3xl"
        style={{ backgroundColor: 'var(--dinovo-mauve)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full opacity-20 blur-3xl"
        style={{ backgroundColor: 'var(--dinovo-powder-blue)' }}
        aria-hidden="true"
      />

      <div className="relative max-w-3xl mx-auto text-center space-y-6">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          Ready to Make Your Restaurant Smarter?
        </h2>
        <p
          className="text-base sm:text-lg leading-relaxed"
          style={{ color: 'var(--dinovo-soft-pink)' }}
        >
          Bring your menu, customer experience and restaurant operations together with Dinovo.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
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
            href="#demo"
            className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold hover:bg-white/10"
            style={{
              border: '1px solid rgba(193, 141, 180, 0.55)',
              color: '#FFFFFF',
            }}
          >
            Explore Product Demo
          </a>
        </div>
      </div>
    </section>
  );
}
