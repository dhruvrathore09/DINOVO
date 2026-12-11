import { CheckCircle2, Layers, Smartphone, Users } from 'lucide-react';

const COMMON_PROBLEMS = [
  'Printed menus are expensive to update whenever dishes or prices change.',
  'Seasonal specials and out-of-stock updates are hard to communicate quickly.',
  'Restaurants have limited digital engagement with dine-in guests.',
  'Traditional and modern restaurants have very different ordering workflows.',
  'Owners end up juggling multiple disconnected tools for menus, tables, and feedback.',
];

export function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-6 space-y-5">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(135, 167, 208, 0.2)',
              color: 'var(--dinovo-navy)',
            }}
          >
            About Dinovo
          </span>

          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Everything Your Restaurant Needs. One Digital Platform.
          </h2>

          <p className="text-base leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Dinovo is a unified digital platform built to help restaurants, cafés, hotels, and food
            outlets modernize their menu experience and operations without forcing every business
            into the same workflow.
          </p>

          <ul className="space-y-3 pt-2">
            {COMMON_PROBLEMS.map((problem) => (
              <li key={problem} className="flex items-start gap-3 text-sm">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--dinovo-mauve)' }}
                />
                <span style={{ color: 'var(--dinovo-slate-blue)' }}>{problem}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Dual Operating Model Positioning */}
        <div className="lg:col-span-6 space-y-4">
          <div
            className="rounded-2xl p-6 sm:p-7"
            style={{
              backgroundColor: 'rgba(226, 202, 216, 0.28)',
              border: '1px solid rgba(193, 141, 180, 0.35)',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--dinovo-navy)', color: 'var(--dinovo-white)' }}
              >
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--dinovo-slate-blue)' }}
                >
                  Operating Mode A
                </p>
                <h3 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Traditional Restaurants &amp; Waiter Ordering
                </h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
              Replace printed menus with smart QR menus while keeping personal waiter service.
              Customers scan, browse items (even offline once previously loaded), and order directly
              through your waiter—no computer or POS system required.
            </p>
          </div>

          <div
            className="rounded-2xl p-6 sm:p-7"
            style={{
              backgroundColor: 'var(--dinovo-surface)',
              border: '1px solid var(--dinovo-border)',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--dinovo-powder-blue)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <p
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--dinovo-slate-blue)' }}
                >
                  Operating Mode B
                </p>
                <h3 className="text-lg font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  Modern Restaurants &amp; Online Ordering
                </h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--dinovo-slate-blue)' }}>
              Enable digital cart, bill review, offers, and table-identified online ordering on the
              exact same QR codes whenever your restaurant wants guests to place orders directly
              from their phones.
            </p>
          </div>

          <div
            className="rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--dinovo-navy)',
              color: 'var(--dinovo-soft-pink)',
            }}
          >
            <Layers className="h-4 w-4 shrink-0" style={{ color: 'var(--dinovo-powder-blue)' }} />
            Switch between Manual Waiter Ordering and Online Ordering without reprinting QR codes.
          </div>
        </div>
      </div>
    </section>
  );
}
