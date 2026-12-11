import {
  Award,
  BarChart3,
  BookOpen,
  LayoutDashboard,
  MessageSquare,
  QrCode,
  ShoppingBag,
  UserCog,
  Users,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { FEATURES_LIST } from '../../data/landingData';

const ICON_MAP: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  menu: BookOpen,
  'qr-tables': QrCode,
  'offline-menu': WifiOff,
  'manual-ordering': Users,
  'online-ordering': ShoppingBag,
  loyalty: Award,
  reviews: MessageSquare,
  'ai-analytics': BarChart3,
  staff: UserCog,
};

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: 'var(--dinovo-surface)',
        borderTop: '1px solid var(--dinovo-border)',
        borderBottom: '1px solid var(--dinovo-border)',
      }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(226, 202, 216, 0.48)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Platform Capabilities
          </span>
          <h2
            className="text-3xl sm:text-4xl font-extrabold tracking-tight"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Powerful Features. Simpler Restaurant Management.
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--dinovo-slate-blue)' }}>
            Everything designed to work together—whether you run a traditional café with waiter
            service or a high-volume digital ordering restaurant.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {FEATURES_LIST.map((feature, index) => {
            const Icon = ICON_MAP[feature.id] || LayoutDashboard;
            const usePinkTint = index % 2 === 1;
            return (
              <article
                key={feature.id}
                className="dinovo-card-hover rounded-2xl bg-white p-5 flex flex-col justify-between"
                style={{ border: '1px solid var(--dinovo-border)' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className="h-10 w-10 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: usePinkTint
                          ? 'rgba(226, 202, 216, 0.48)'
                          : 'rgba(135, 167, 208, 0.24)',
                        color: 'var(--dinovo-navy)',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--dinovo-surface-alt)',
                        color: 'var(--dinovo-slate-blue)',
                      }}
                    >
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="text-base font-bold leading-snug" style={{ color: 'var(--dinovo-navy)' }}>
                    {feature.title}
                  </h3>
                  <p
                    className="mt-2 text-xs sm:text-sm leading-relaxed"
                    style={{ color: 'var(--dinovo-slate-blue)' }}
                  >
                    {feature.description}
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
