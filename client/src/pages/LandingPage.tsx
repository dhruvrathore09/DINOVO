import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar, scrollToLandingSection } from '../components/landing/Navbar';
import { HeroSection } from '../components/landing/HeroSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { AboutSection } from '../components/landing/AboutSection';
import { DemoSection } from '../components/landing/DemoSection';
import { PricingSection } from '../components/landing/PricingSection';
import { Footer } from '../components/landing/Footer';
import { PlaceholderModal, type PlaceholderContext } from '../components/PlaceholderModal';

export function LandingPage() {
  const navigate = useNavigate();
  const { owner } = useAuth();
  const [modalContext, setModalContext] = useState<PlaceholderContext | null>(null);

  const goLogin = () => navigate('/login');
  const goRegister = () => navigate('/register');
  const handleSelectPlan = (planName: string) => {
    if (planName.toLowerCase() === 'pro') {
      navigate(owner ? '/dashboard/upgrade' : '/upgrade');
      return;
    }
    navigate('/register');
  };

  const openFooterPlaceholder = (topic: 'contact' | 'support' | 'privacy' | 'terms' | 'social') => {
    const map: Record<typeof topic, PlaceholderContext> = {
      contact: {
        phaseNote: 'Placeholder Destination',
        title: 'Contact Dinovo',
        subtitle: 'Official contact channels will be added here.',
        details: 'Contact details and inquiry forms will be published when onboarding goes live.',
      },
      support: {
        phaseNote: 'Placeholder Destination',
        title: 'Help & Support',
        subtitle: 'Dinovo Help Center placeholder.',
        details: 'Restaurant onboarding guides and support workflows will be linked here.',
      },
      privacy: {
        phaseNote: 'Placeholder Destination',
        title: 'Privacy Policy',
        subtitle: 'Legal documentation placeholder.',
        details: 'Dinovo’s full Privacy Policy will be published here prior to launch.',
      },
      terms: {
        phaseNote: 'Placeholder Destination',
        title: 'Terms & Conditions',
        subtitle: 'Legal documentation placeholder.',
        details: 'Dinovo’s Terms & Conditions will be published here before public launch.',
      },
      social: {
        phaseNote: 'Placeholder Destination',
        title: 'Social Links',
        subtitle: 'Official social profiles have not been linked yet.',
        details: 'Verified social handles will be connected here once published.',
      },
    };
    setModalContext(map[topic]);
  };

  return (
    <div className="dinovo-landing min-h-screen flex flex-col">
      <Navbar onLogin={goLogin} onGetStarted={goRegister} />

      <main className="flex-1">
        <HeroSection onGetStarted={goRegister} />
        <FeaturesSection />
        <HowItWorksSection />
        <DemoSection />
        <PricingSection onSelectPlan={handleSelectPlan} />
        <AboutSection />
      </main>

      <Footer onOpenPlaceholder={openFooterPlaceholder} />

      <PlaceholderModal
        context={modalContext}
        onClose={() => setModalContext(null)}
        onExploreDemo={() => scrollToLandingSection('product-demo')}
      />
    </div>
  );
}
