import { LANDING_NAV_LINKS, scrollToLandingSection } from './Navbar';

interface FooterProps {
  onOpenPlaceholder: (topic: 'contact' | 'support' | 'privacy' | 'terms' | 'social') => void;
}

export function Footer({ onOpenPlaceholder }: FooterProps) {
  return (
    <footer
      className="py-14 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: '#3A3D3A',
        color: '#F7F2E0',
      }}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <span className="font-logo text-[30px] leading-none tracking-[0.06em] text-[#F7F2E0] block">
            DINOVO
          </span>
          <p className="text-xs leading-relaxed" style={{ color: 'rgba(247, 242, 224, 0.74)' }}>
            Smart QR menus, flexible waiter or online ordering, and calm digital hospitality tools
            for restaurants and cafés.
          </p>
        </div>

        <div>
          <h3 className="font-manrope text-xs font-bold uppercase tracking-wider text-[#DAC2B2] mb-3">
            Platform
          </h3>
          <ul className="space-y-1 text-xs">
            {LANDING_NAV_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToLandingSection(link.id);
                  }}
                  className="inline-flex items-center min-h-[44px] min-w-[44px] pr-2 hover:underline"
                  style={{ color: 'rgba(247, 242, 224, 0.85)' }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-manrope text-xs font-bold uppercase tracking-wider text-[#DAC2B2] mb-3">
            Help &amp; Legal
          </h3>
          <ul className="space-y-1 text-xs">
            {(['contact', 'support', 'privacy', 'terms'] as const).map((topic) => (
              <li key={topic}>
                <button
                  type="button"
                  onClick={() => onOpenPlaceholder(topic)}
                  className="inline-flex items-center min-h-[44px] min-w-[44px] pr-2 cursor-pointer hover:underline capitalize"
                  style={{ color: 'rgba(247, 242, 224, 0.85)' }}
                >
                  {topic === 'privacy'
                    ? 'Privacy Policy'
                    : topic === 'terms'
                      ? 'Terms & Conditions'
                      : topic}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-manrope text-xs font-bold uppercase tracking-wider text-[#DAC2B2] mb-3">
            Connect
          </h3>
          <button
            type="button"
            onClick={() => onOpenPlaceholder('social')}
            className="inline-flex items-center min-h-[44px] text-xs cursor-pointer hover:underline"
            style={{ color: 'rgba(247, 242, 224, 0.85)' }}
          >
            Social Links (Coming Soon)
          </button>
        </div>
      </div>

      <div
        className="max-w-7xl mx-auto mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
        style={{
          borderTop: '1px solid rgba(218, 194, 178, 0.25)',
          color: 'rgba(247, 242, 224, 0.68)',
        }}
      >
        <p>© 2026 DINOVO. All rights reserved.</p>
        <p>Smarter Restaurants. Better Experiences.</p>
      </div>
    </footer>
  );
}
