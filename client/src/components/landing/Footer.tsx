import { DinovoLogo } from '../DinovoLogo';

interface FooterProps {
  onOpenPlaceholder: (topic: 'contact' | 'support' | 'privacy' | 'terms' | 'social') => void;
}

export function Footer({ onOpenPlaceholder }: FooterProps) {
  return (
    <footer
      className="py-14 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: 'var(--dinovo-charcoal-navy)',
        color: 'rgba(255, 255, 255, 0.8)',
      }}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <DinovoLogo variant="light" />
          <p className="text-xs leading-relaxed" style={{ color: 'rgba(255, 255, 255, 0.68)' }}>
            Modern digital QR menus, flexible waiter or online ordering, and smart restaurant
            insights—designed for traditional cafés and modern dining spaces alike.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Platform</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <a href="#about" className="hover:text-white">
                About Us
              </a>
            </li>
            <li>
              <a href="#features" className="hover:text-white">
                Features
              </a>
            </li>
            <li>
              <a href="#how-it-works" className="hover:text-white">
                How It Works
              </a>
            </li>
            <li>
              <a href="#demo" className="hover:text-white">
                Product Demo
              </a>
            </li>
            <li>
              <a href="#pricing" className="hover:text-white">
                Pricing
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
            Help &amp; Legal
          </h3>
          <ul className="space-y-2 text-xs">
            <li>
              <button
                type="button"
                onClick={() => onOpenPlaceholder('contact')}
                className="hover:text-white cursor-pointer"
              >
                Contact
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPlaceholder('support')}
                className="hover:text-white cursor-pointer"
              >
                Support
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPlaceholder('privacy')}
                className="hover:text-white cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenPlaceholder('terms')}
                className="hover:text-white cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Connect</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <button
                type="button"
                onClick={() => onOpenPlaceholder('social')}
                className="hover:text-white cursor-pointer"
              >
                Social Media Links (Coming Soon)
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div
        className="max-w-7xl mx-auto mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
        style={{
          borderTop: '1px solid rgba(135, 167, 208, 0.16)',
          color: 'rgba(255, 255, 255, 0.6)',
        }}
      >
        <p>© 2026 Dinovo. All rights reserved.</p>
        <p>Smarter Restaurants. Better Experiences.</p>
      </div>
    </footer>
  );
}
