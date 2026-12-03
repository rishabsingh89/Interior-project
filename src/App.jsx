import { useState, useEffect, useCallback } from 'react';
import { LEGAL_DOCS } from './data/studioData';
import {
  DEFAULT_LATEST_PROJECTS,
  loadLatestProjects,
  saveCloudProjects,
} from './data/latestProjectsStore';
import {
  DEFAULT_SHOWCASE_PROJECTS,
  loadShowcaseProjects,
  saveShowcaseProjects,
} from './data/showcaseProjectsStore';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import LatestProjects from './components/LatestProjects';
import ProjectShowcase from './components/ProjectShowcase';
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
import AboutUsPage from './components/AboutUsPage';
import AdminDashboard from './components/AdminDashboard';

const PAGE_TITLES = {
  home: 'Efive Studio — Architecture, Interior Design & Turnkey Execution',
  'about-us': 'About Us — Efive Studio',
  'construction-calculator': 'Construction Cost Calculator — Efive Studio',
  'vastu-calculator': 'Vastu Cost Calculator & Zone Audit — Efive Studio',
  admin: 'Admin Dashboard · Our Latest Project — Efive Studio',
};

function getPageFromLocation() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (
    path === '/admin' ||
    path === '/admin-dashboard' ||
    hash === '#admin' ||
    hash === '#admin-dashboard'
  ) {
    return 'admin';
  }
  if (hash === '#about-us') return 'about-us';
  if (hash === '#construction-calculator') return 'construction-calculator';
  if (hash === '#vastu-calculator') return 'vastu-calculator';
  return 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState(() => getPageFromLocation());
  const [activeSection, setActiveSection] = useState('hero');
  const [selectedPackage, setSelectedPackage] = useState('');
  const [enquiryPrefill, setEnquiryPrefill] = useState(null);
  const [modal, setModal] = useState(null);
  const [showBackTop, setShowBackTop] = useState(false);
  const [latestProjects, setLatestProjects] = useState(DEFAULT_LATEST_PROJECTS);
  const [showcaseProjects, setShowcaseProjects] = useState(DEFAULT_SHOWCASE_PROJECTS);

  useEffect(() => {
    let mounted = true;
    loadLatestProjects().then((stored) => {
      if (mounted && Array.isArray(stored)) {
        setLatestProjects(stored);
      }
    });
    loadShowcaseProjects().then((storedShowcase) => {
      if (mounted && Array.isArray(storedShowcase)) {
        setShowcaseProjects(storedShowcase);
      }
    });
    const onSynced = (e) => {
      const synced = e?.detail?.projects;
      if (mounted && Array.isArray(synced)) {
        setLatestProjects(synced);
      }
    };
    window.addEventListener('efive-projects-synced', onSynced);
    return () => {
      mounted = false;
      window.removeEventListener('efive-projects-synced', onSynced);
    };
  }, []);

  const handleUpdateLatestProjects = useCallback(async (nextList, passwordOverride) => {
    setLatestProjects(nextList);
    const saved = await saveCloudProjects(nextList, passwordOverride);
    if (Array.isArray(saved?.projects)) {
      setLatestProjects(saved.projects);
    }
    return saved;
  }, []);

  const handleUpdateShowcaseProjects = useCallback(async (nextList, passwordOverride) => {
    setShowcaseProjects(nextList);
    const saved = await saveShowcaseProjects(nextList, passwordOverride);
    if (Array.isArray(saved?.projects)) {
      setShowcaseProjects(saved.projects);
    }
    return saved;
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[activePage] || PAGE_TITLES.home;
  }, [activePage]);

  useEffect(() => {
    const syncRoute = () => {
      const next = getPageFromLocation();
      setActivePage(next);
      if (next !== 'home') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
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
    const targetUrl =
      page === 'home' ? '/' : page === 'admin' ? '/admin' : `/#${page}`;
    const currentUrl = window.location.pathname + window.location.hash;
    if (currentUrl !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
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
      const nextUrl = sectionId && sectionId !== 'hero' ? `/#${sectionId}` : '/';
      window.history.pushState(null, '', nextUrl);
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
    if (href === '#about-us') {
      openPage('about-us');
    } else if (href === '#construction-calculator') {
      openPage('construction-calculator');
    } else if (href === '#vastu-calculator') {
      openPage('vastu-calculator');
    } else if (href === '#admin' || href === '#admin-dashboard') {
      openPage('admin');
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
        onOpenPage={openPage}
      />

      <main>
        {activePage === 'admin' && (
          <AdminDashboard
            projects={latestProjects}
            showcaseProjects={showcaseProjects}
            onUpdateProjects={handleUpdateLatestProjects}
            onUpdateShowcaseProjects={handleUpdateShowcaseProjects}
            onBackHome={() => openPage('home')}
            onViewLatestSection={() => navigateHomeSection('latest-projects')}
            onViewShowcaseSection={() => navigateHomeSection('project-portfolios')}
          />
        )}

        {activePage === 'about-us' && (
          <AboutUsPage
            onBackHome={() => openPage('home')}
            onSwitchPage={openPage}
            onStartProject={() => navigateHomeSection('contact')}
          />
        )}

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
            <LatestProjects projects={latestProjects} />
            <ProjectShowcase projects={showcaseProjects} />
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
