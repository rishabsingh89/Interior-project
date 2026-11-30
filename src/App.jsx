import { useState, useEffect, useCallback } from 'react';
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
import ConstructionCalculator from './components/ConstructionCalculator';
import VastuCalculator from './components/VastuCalculator';

const PAGE_TITLES = {
  home: 'Efive Studio — Architecture, Interior Design & Turnkey Execution',
  'construction-calculator': 'Construction Cost Calculator — Efive Studio',
  'vastu-calculator': 'Vastu Cost Calculator & Zone Audit — Efive Studio',
};

function getPageFromHash(hash) {
  if (hash === '#construction-calculator') return 'construction-calculator';
  if (hash === '#vastu-calculator') return 'vastu-calculator';
  return 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState(() => getPageFromHash(window.location.hash));
  const [activeSection, setActiveSection] = useState('hero');
  const [selectedPackage, setSelectedPackage] = useState('');
  const [enquiryPrefill, setEnquiryPrefill] = useState(null);
  const [modal, setModal] = useState(null);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    document.title = PAGE_TITLES[activePage] || PAGE_TITLES.home;
  }, [activePage]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getPageFromHash(window.location.hash);
      setActivePage(next);
      if (next !== 'home') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (activePage !== 'home') return;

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

    return () => {
      obs.disconnect();
      revealObs.disconnect();
    };
  }, [activePage]);

  const openPage = useCallback((page) => {
    setModal(null);
    setActivePage(page);
    const targetHash = page === 'home' ? '' : `#${page}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateHomeSection = useCallback((sectionId) => {
    setModal(null);
    const scrollTarget = () => {
      if (!sectionId || sectionId === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    };

    if (activePage !== 'home') {
      setActivePage('home');
      const nextHash = sectionId && sectionId !== 'hero' ? `#${sectionId}` : '';
      window.history.pushState(null, '', nextHash || window.location.pathname);
      setTimeout(scrollTarget, 60);
    } else {
      scrollTarget();
    }
  }, [activePage]);

  const handleSelectPreset = (preset) => {
    setModal(null);
    setEnquiryPrefill(null);
    setSelectedPackage(preset);
    navigateHomeSection('contact');
  };

  const handleProceedFromCalculator = (prefill) => {
    setSelectedPackage('');
    setEnquiryPrefill(prefill);
    navigateHomeSection('contact');
  };

  const handleNavigateLink = (href) => {
    if (href === '#construction-calculator') {
      openPage('construction-calculator');
    } else if (href === '#vastu-calculator') {
      openPage('vastu-calculator');
    } else if (href.startsWith('#')) {
      navigateHomeSection(href.slice(1));
    }
  };

  return (
    <>
      <Navbar
        activeSection={activeSection}
        activePage={activePage}
        onNavigateHome={navigateHomeSection}
      />

      <main>
        {activePage === 'construction-calculator' && (
          <ConstructionCalculator
            onBackHome={() => openPage('home')}
            onSwitchPage={openPage}
            onProceedToEnquiry={handleProceedFromCalculator}
          />
        )}

        {activePage === 'vastu-calculator' && (
          <VastuCalculator
            onBackHome={() => openPage('home')}
            onSwitchPage={openPage}
            onProceedToEnquiry={handleProceedFromCalculator}
          />
        )}

        {activePage === 'home' && (
          <>
            <Hero onOpenPage={openPage} />
            <StatsStrip />
            <About />
            <Services
              onOpenService={(data) => setModal({ type: 'service', data })}
              onOpenPage={openPage}
              onNavigateSection={navigateHomeSection}
            />
            <Projects onOpenProject={(data) => setModal({ type: 'project', data })} />
            <Process />
            <Pricing onSelectPackage={handleSelectPreset} />
            <WhyChooseUs />
            <Standards />
            <EnquirySection
              selectedPackage={selectedPackage}
              enquiryPrefill={enquiryPrefill}
              onClearPackage={() => {
                setSelectedPackage('');
                setEnquiryPrefill(null);
              }}
            />
          </>
        )}
      </main>

      <Footer
        onOpenLegal={(key) => setModal({ type: 'legal', data: LEGAL_DOCS[key] })}
        onOpenPage={openPage}
        onNavigateHome={navigateHomeSection}
      />

      <DetailModal
        modal={modal}
        onClose={() => setModal(null)}
        onSelectPreset={handleSelectPreset}
        onNavigateLink={handleNavigateLink}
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
