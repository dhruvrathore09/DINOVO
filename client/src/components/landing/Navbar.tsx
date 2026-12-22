import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

export const LANDING_NAV_LINKS = [
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'product-demo', label: 'Product Demo' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'about-us', label: 'About Us' },
] as const;

interface NavbarProps {
  onLogin: () => void;
  onGetStarted: () => void;
}

export function scrollToLandingSection(sectionId: string) {
  const target = document.getElementById(sectionId);
  if (!target) return;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const headerOffset = 72;
  const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;

  window.scrollTo({
    top: Math.max(0, top),
    behavior: prefersReduced ? 'auto' : 'smooth',
  });
}

export function Navbar({ onLogin, onGetStarted }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  useEffect(() => {
    const updateActive = () => {
      const triggerY = window.scrollY + 130;
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;

      if (nearBottom) {
        setActiveSection(LANDING_NAV_LINKS[LANDING_NAV_LINKS.length - 1].id);
        return;
      }

      let current = '';
      for (const link of LANDING_NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= triggerY) {
          current = link.id;
        }
      }
      setActiveSection(current);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMobileOpen(false);
    scrollToLandingSection(id);
  };

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-md"
      style={{
        backgroundColor: 'rgba(247, 242, 224, 0.92)',
        borderBottom: '1px solid #DAC2B2',
      }}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 h-[72px] flex items-center justify-between gap-4">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
          }}
          aria-label="DINOVO Home"
          className="inline-flex items-center min-h-[44px] px-1 shrink-0 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BF897F]/60"
        >
          <span
            className="font-logo text-[30px] sm:text-[32px] leading-none tracking-[0.06em]"
            style={{ color: '#3A3D3A' }}
          >
            DINOVO
          </span>
        </a>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1 xl:gap-2">
          {LANDING_NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                className={`dinovo-nav-link relative inline-flex items-center min-h-[44px] px-3 text-sm rounded-lg transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BF897F]/50 ${
                  isActive
                    ? 'is-active text-[#3A3D3A] font-bold'
                    : 'text-[#707B6D] font-medium hover:text-[#3A3D3A]'
                }`}
              >
                {link.label}
                <span
                  className="nav-link-line absolute left-3 right-3 bottom-2 h-[2px] rounded-full"
                  style={{ backgroundColor: '#BF897F' }}
                  aria-hidden="true"
                />
              </a>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onLogin}
            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full text-sm font-semibold cursor-pointer hover:bg-[#DAC2B2]/35"
            style={{ color: '#3A3D3A' }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full text-sm font-semibold cursor-pointer shadow-sm hover:opacity-90"
            style={{
              backgroundColor: '#3A3D3A',
              color: '#F7F2E0',
            }}
          >
            Get Started
          </button>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full cursor-pointer hover:bg-[#DAC2B2]/35"
          style={{ color: '#3A3D3A', border: '1px solid #DAC2B2' }}
          aria-expanded={mobileOpen}
          aria-controls="mobile-landing-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-landing-menu"
          className="lg:hidden px-4 pb-5 pt-3 space-y-3"
          style={{
            backgroundColor: '#F7F2E0',
            borderTop: '1px solid #DAC2B2',
          }}
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {LANDING_NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => handleNavClick(e, link.id)}
                  className="flex items-center justify-between min-h-[44px] px-4 rounded-xl text-sm font-medium"
                  style={{
                    color: isActive ? '#3A3D3A' : '#707B6D',
                    backgroundColor: isActive ? 'rgba(218, 194, 178, 0.45)' : 'transparent',
                    fontWeight: isActive ? 700 : 500,
                  }}
                >
                  <span>{link.label}</span>
                  {isActive && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: '#BF897F' }}
                      aria-hidden="true"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div
            className="pt-3 flex flex-col sm:flex-row gap-2.5"
            style={{ borderTop: '1px solid #DAC2B2' }}
          >
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLogin();
              }}
              className="w-full min-h-[44px] rounded-full px-5 text-sm font-semibold cursor-pointer"
              style={{
                border: '1px solid #3A3D3A',
                color: '#3A3D3A',
              }}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onGetStarted();
              }}
              className="w-full min-h-[44px] rounded-full px-5 text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: '#3A3D3A',
                color: '#F7F2E0',
              }}
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
