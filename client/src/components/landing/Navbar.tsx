import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { DinovoLogo } from '../DinovoLogo';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'about', label: 'About Us' },
  { id: 'demo', label: 'Product Demo' },
  { id: 'pricing', label: 'Pricing' },
];

interface NavbarProps {
  onOpenAuthPlaceholder: (mode: 'login' | 'signup') => void;
}

export function Navbar({ onOpenAuthPlaceholder }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 120;
      for (let i = NAV_LINKS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_LINKS[i].id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(NAV_LINKS[i].id);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md"
      style={{ borderBottom: '1px solid var(--dinovo-border)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a href="#home" aria-label="Dinovo Home" className="shrink-0">
          <DinovoLogo variant="dark" />
        </a>

        {/* Middle Navigation Links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="text-sm font-medium py-1 relative"
                style={{
                  color: isActive ? 'var(--dinovo-navy)' : 'var(--dinovo-slate-blue)',
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                {link.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--dinovo-powder-blue)' }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAuthPlaceholder('login')}
            className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer hover:bg-slate-100"
            style={{ color: 'var(--dinovo-navy)' }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onOpenAuthPlaceholder('signup')}
            className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--dinovo-powder-blue)',
              color: 'var(--dinovo-navy)',
            }}
          >
            Get Started
          </button>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden p-2 rounded-xl cursor-pointer hover:bg-slate-100"
          style={{ color: 'var(--dinovo-navy)' }}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden bg-white px-4 pb-5 pt-2 space-y-2"
          style={{ borderTop: '1px solid var(--dinovo-border)' }}
        >
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={handleLinkClick}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium hover:bg-slate-50"
                style={{
                  color:
                    activeSection === link.id
                      ? 'var(--dinovo-navy)'
                      : 'var(--dinovo-slate-blue)',
                  backgroundColor:
                    activeSection === link.id ? 'rgba(226, 202, 216, 0.25)' : 'transparent',
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div
            className="pt-3 flex flex-col sm:flex-row gap-2.5"
            style={{ borderTop: '1px solid var(--dinovo-border)' }}
          >
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuthPlaceholder('login');
              }}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
              style={{
                border: '1px solid var(--dinovo-border-strong)',
                color: 'var(--dinovo-navy)',
              }}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuthPlaceholder('signup');
              }}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--dinovo-powder-blue)',
                color: 'var(--dinovo-navy)',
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
