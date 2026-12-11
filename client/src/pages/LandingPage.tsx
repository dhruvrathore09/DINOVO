import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/landing/Navbar';
import { HeroSection } from '../components/landing/HeroSection';
import { ValueStrip } from '../components/landing/ValueStrip';
import { AboutSection } from '../components/landing/AboutSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { ProductShowcase } from '../components/landing/ProductShowcase';
import { WhyDinovoSection } from '../components/landing/WhyDinovoSection';
import { DemoSection } from '../components/landing/DemoSection';
import { PricingSection } from '../components/landing/PricingSection';
import { FAQSection } from '../components/landing/FAQSection';
import { FinalCTA } from '../components/landing/FinalCTA';
import { Footer } from '../components/landing/Footer';
import { PlaceholderModal, type PlaceholderContext } from '../components/PlaceholderModal';

export function LandingPage() {
  const navigate = useNavigate();
  const [modalContext, setModalContext] = useState<PlaceholderContext | null>(null);

  const handleAuthAction = (mode: 'login' | 'signup') => {
    navigate(mode === 'login' ? '/login' : '/register');
  };

  const handlePlanSelect = () => {
    navigate('/register');
  };

  const openFooterPlaceholder = (topic: 'contact' | 'support' | 'privacy' | 'terms' | 'social') => {
    const map: Record<typeof topic, PlaceholderContext> = {
      contact: {
        phaseNote: 'Placeholder Destination',
        title: 'Contact Dinovo',
        subtitle: 'Official contact channels will be added here.',
        details:
          'Contact details and inquiry forms will be published when Dinovo onboarding goes live.',
      },
      support: {
        phaseNote: 'Placeholder Destination',
        title: 'Help & Support',
        subtitle: 'Dinovo Help Center is planned alongside upcoming modules.',
        details:
          'Dedicated restaurant onboarding guides and support workflows will be linked here in a future phase.',
      },
      privacy: {
        phaseNote: 'Placeholder Destination',
        title: 'Privacy Policy',
        subtitle: 'Legal documentation placeholder.',
        details:
          'Dinovo’s full Privacy Policy covering restaurant and guest data handling will be published here prior to launch.',
      },
      terms: {
        phaseNote: 'Placeholder Destination',
        title: 'Terms & Conditions',
        subtitle: 'Legal documentation placeholder.',
        details:
          'Dinovo’s Terms & Conditions will be published here before public launch.',
      },
      social: {
        phaseNote: 'Placeholder Destination',
        title: 'Social Media Links',
        subtitle: 'Official social profiles have not been linked yet.',
        details:
          'Verified social handles will be connected here once published.',
      },
    };
    setModalContext(map[topic]);
  };

  const scrollToDemo = () => {
    document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar onOpenAuthPlaceholder={handleAuthAction} />

      <main className="flex-1">
        <HeroSection onGetStarted={() => handleAuthAction('signup')} />
        <ValueStrip />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <ProductShowcase />
        <WhyDinovoSection />
        <DemoSection />
        <PricingSection onSelectPlan={handlePlanSelect} />
        <FAQSection />
        <FinalCTA onGetStarted={() => handleAuthAction('signup')} />
      </main>

      <Footer onOpenPlaceholder={openFooterPlaceholder} />

      <PlaceholderModal
        context={modalContext}
        onClose={() => setModalContext(null)}
        onExploreDemo={scrollToDemo}
      />
    </div>
  );
}
