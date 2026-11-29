import { useState, useEffect } from 'react';
import { LEGAL_DOCS } from './data/studioData';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import StatsStrip from './components/StatsStrip';
import About from './components/About';
import Services from './components/Services';
import Projects from './components/Projects';
import Process from './components/Process';
import Pricing from './components/Pricing';
import WhyChooseUs from './components/WhyChooseUs';
import Standards from './components/Standards';
import EnquirySection from './components/EnquirySection';
import Footer from './components/Footer';
import DetailModal from './components/DetailModal';

export default function App() {
  const [activeSection, setActiveSection] = useState('hero');
  const [selectedPackage, setSelectedPackage] = useState('');
  const [modal, setModal] = useState(null);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const sections = document.querySelectorAll('section[id]');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { threshold: 0.35 }
    );
    sections.forEach((s) => obs.observe(s));

    const revealTargets = document.querySelectorAll(
      '.about-images, .about-text, .service-card, .project-circle-item, .process-step, .pricing-card, .standard-item, .enquiry-card, .enquiry-sidebar'
    );
    revealTargets.forEach((el, idx) => {
      el.classList.add('reveal-modern');
      el.style.transitionDelay = `${Math.min((idx % 4) * 70, 210)}ms`;
    });

    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    revealTargets.forEach((el) => revealObs.observe(el));

    const onScroll = () => setShowBackTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      obs.disconnect();
      revealObs.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleSelectPreset = (preset) => {
    setModal(null);
    setSelectedPackage(preset);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <Navbar activeSection={activeSection} />
      <main>
        <Hero />
        <StatsStrip />
        <About />
        <Services onOpenService={(data) => setModal({ type: 'service', data })} />
        <Projects onOpenProject={(data) => setModal({ type: 'project', data })} />
        <Process />
        <Pricing onSelectPackage={handleSelectPreset} />
        <WhyChooseUs />
        <Standards />
        <EnquirySection
          selectedPackage={selectedPackage}
          onClearPackage={() => setSelectedPackage('')}
        />
      </main>
      <Footer onOpenLegal={(key) => setModal({ type: 'legal', data: LEGAL_DOCS[key] })} />

      <DetailModal
        modal={modal}
        onClose={() => setModal(null)}
        onSelectPreset={handleSelectPreset}
      />

      <button
        className={`back-top ${showBackTop ? 'visible' : ''}`}
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <i className="fa fa-chevron-up" /> Top
      </button>
    </>
  );
}
