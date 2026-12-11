import { BarChart3, QrCode, SlidersHorizontal, Sparkles } from 'lucide-react';

const VALUE_ITEMS = [
  {
    icon: QrCode,
    title: 'Digital Menus',
    subtitle: 'Instant QR access in any mobile browser',
  },
  {
    icon: SlidersHorizontal,
    title: 'Flexible Ordering',
    subtitle: 'Manual waiter service or online ordering',
  },
  {
    icon: Sparkles,
    title: 'Customer Engagement',
    subtitle: 'Reviews, loyalty points, and wait-time fun',
  },
  {
    icon: BarChart3,
    title: 'Restaurant Insights',
    subtitle: 'Clear analytics grounded in real data',
  },
];

export function ValueStrip() {
  return (
    <section
      aria-label="Core value propositions"
      className="py-8 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: 'var(--dinovo-surface)',
        borderBottom: '1px solid var(--dinovo-border)',
      }}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {VALUE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-center gap-3.5">
              <span
                className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'rgba(226, 202, 216, 0.5)',
                  color: 'var(--dinovo-navy)',
                }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-bold" style={{ color: 'var(--dinovo-navy)' }}>
                  {item.title}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--dinovo-slate-blue)' }}>
                  {item.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
