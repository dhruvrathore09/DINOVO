import {
  BarChart3,
  BookOpen,
  MessageSquareHeart,
  QrCode,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';

const FEATURES = [
  {
    icon: BookOpen,
    tag: 'Menu Control',
    title: 'Smart QR Menus',
    description:
      'Publish dishes, prices, dietary tags, and availability updates from one dashboard without reprinting paper menus.',
  },
  {
    icon: SlidersHorizontal,
    tag: 'Flexible Modes',
    title: 'Manual or Online Ordering',
    description:
      'Keep personal waiter ordering for traditional dining rooms or switch to digital cart ordering anytime.',
  },
  {
    icon: QrCode,
    tag: 'Table Identity',
    title: 'Unique Table QR Codes',
    description:
      'Generate one dedicated QR stand per table so every guest scan automatically recognizes where they are seated.',
  },
  {
    icon: WifiOff,
    tag: 'Offline Cache',
    title: 'Reliable Menu Access',
    description:
      'Guests can reopen a previously loaded menu on their phone even if dining-room connectivity drops.',
  },
  {
    icon: MessageSquareHeart,
    tag: 'Engagement',
    title: 'Reviews & Guest Loyalty',
    description:
      'Invite direct table feedback and configure simple visit rewards without requiring guests to install an app.',
  },
  {
    icon: BarChart3,
    tag: 'Insights',
    title: 'AI-Powered Insights',
    description:
      'Surface practical menu and service observations grounded in your restaurant’s recorded activity.',
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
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
              backgroundColor: 'rgba(191, 137, 127, 0.2)',
              color: '#3A3D3A',
              border: '1px solid rgba(191, 137, 127, 0.4)',
            }}
          >
            Features
          </span>
          <h2 className="font-fraunces text-3xl sm:text-4xl font-semibold text-[#3A3D3A]">
            Thoughtful Tools for{' '}
            <span className="italic font-normal" style={{ color: '#707B6D' }}>
              Every Table.
            </span>
          </h2>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: '#707B6D' }}>
            Placeholder overview of core Dinovo capabilities designed for cafés, family
            restaurants, and modern dining spaces.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((item, idx) => {
            const Icon = item.icon;
            const useSalmon = idx % 2 === 1;
            return (
              <article
                key={item.title}
                className="landing-card-pop rounded-3xl p-6 flex flex-col justify-between"
                style={{
                  backgroundColor: '#F7F2E0',
                  border: '1px solid #DAC2B2',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span
                      className="h-11 w-11 rounded-2xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: useSalmon
                          ? 'rgba(191, 137, 127, 0.22)'
                          : 'rgba(112, 123, 109, 0.16)',
                        color: '#3A3D3A',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'rgba(218, 194, 178, 0.45)',
                        color: '#3A3D3A',
                      }}
                    >
                      {item.tag}
                    </span>
                  </div>

                  <h3 className="font-fraunces text-xl font-semibold text-[#3A3D3A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: '#707B6D' }}>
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
