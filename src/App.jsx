import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { LEGAL_DOCS } from './data/studioData';
import {
  DEFAULT_LATEST_PROJECTS,
  isAdminSessionActive,
  loadLatestProjects,
  saveCloudProjects,
} from './data/latestProjectsStore';
import {
  DEFAULT_SHOWCASE_PROJECTS,
  getDynamicPublishedProjects,
  loadShowcaseProjects,
  saveShowcaseProjects,
  subscribeShowcaseUpdates,
} from './data/showcaseProjectsStore';
import {
  DEFAULT_SERVICE_IMAGES,
  readServiceImagesCacheSync,
  loadServiceImages,
  saveServiceImages,
} from './data/serviceImagesStore';
import {
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_BLOG_POSTS,
  readBlogsCacheSync,
  loadBlogsState,
  saveCloudBlogs,
} from './data/blogsStore';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProjectShowcase from './components/ProjectShowcase';
import Services from './components/Services';
import Projects from './components/Projects';
import Process from './components/Process';
import WhyChooseUs from './components/WhyChooseUs';
import EnquirySection from './components/EnquirySection';
import Footer from './components/Footer';
import WhatsAppFloat from './components/WhatsAppFloat';
import { trackPageView } from './utils/analytics';
import { applyRouteSeo, getRoutePath } from './utils/seo';

const DetailModal = lazy(() => import('./components/DetailModal'));
const ConstructionCalculator = lazy(() => import('./components/ConstructionCalculator'));
const VastuCalculator = lazy(() => import('./components/VastuCalculator'));
const AboutUsPage = lazy(() => import('./components/AboutUsPage'));
const BlogsPage = lazy(() => import('./components/BlogsPage'));
const ProjectDetailPage = lazy(() => import('./components/ProjectDetailPage'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

function getRouteFromLocation() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const rawPath = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.toLowerCase();
  if (
    path === '/admin' ||
    path === '/admin-dashboard' ||
    hash === '#admin' ||
    hash === '#admin-dashboard' ||
    hash === '#admin-blogs'
  ) {
    return { page: 'admin', blogSlug: '', projectSlug: '' };
  }
  if (path === '/about-us' || hash === '#about-us') {
    return { page: 'about-us', blogSlug: '', projectSlug: '' };
  }
  if (path.startsWith('/projects/') && !/\.(webp|jpg|jpeg|png|gif|svg|avif)$/i.test(rawPath)) {
    const slug = decodeURIComponent(rawPath.slice('/projects/'.length));
    if (slug) {
      return { page: 'project-detail', blogSlug: '', projectSlug: slug };
    }
  }
  if (hash.startsWith('#project/')) {
    const slug = decodeURIComponent(window.location.hash.slice('#project/'.length));
    if (slug) {
      return { page: 'project-detail', blogSlug: '', projectSlug: slug };
    }
  }
  if (path.startsWith('/blogs/')) {
    const slug = decodeURIComponent(rawPath.slice('/blogs/'.length));
    return { page: 'blogs', blogSlug: slug, projectSlug: '' };
  }
  if (path === '/blogs' || hash === '#blogs') {
    return { page: 'blogs', blogSlug: '', projectSlug: '' };
  }
  if (path === '/construction-calculator' || hash === '#construction-calculator') {
    return { page: 'construction-calculator', blogSlug: '', projectSlug: '' };
  }
  if (path === '/vastu-calculator' || hash === '#vastu-calculator') {
    return { page: 'vastu-calculator', blogSlug: '', projectSlug: '' };
  }
  return { page: 'home', blogSlug: '', projectSlug: '' };
}

export default function App() {
  const [activePage, setActivePage] = useState(() => getRouteFromLocation().page);
  const [activeBlogSlug, setActiveBlogSlug] = useState(() => getRouteFromLocation().blogSlug);
  const [activeProjectSlug, setActiveProjectSlug] = useState(() => getRouteFromLocation().projectSlug);
  const [activeSection, setActiveSection] = useState('hero');
  const [selectedPackage, setSelectedPackage] = useState('');
  const [enquiryPrefill, setEnquiryPrefill] = useState(null);
  const [modal, setModal] = useState(null);
  const [latestProjects, setLatestProjects] = useState(DEFAULT_LATEST_PROJECTS);
  const [showcaseProjects, setShowcaseProjects] = useState(DEFAULT_SHOWCASE_PROJECTS);
  const [serviceImages, setServiceImages] = useState(
    () => readServiceImagesCacheSync() || DEFAULT_SERVICE_IMAGES
  );
  const [blogState, setBlogState] = useState(
    () =>
      readBlogsCacheSync() || {
        categories: DEFAULT_BLOG_CATEGORIES,
        posts: DEFAULT_BLOG_POSTS,
      }
  );

  useEffect(() => {
    let mounted = true;
    const includeDrafts = activePage === 'admin' && isAdminSessionActive();
    loadShowcaseProjects({
      includeDrafts,
      onFastReady: (fastList) => {
        if (mounted && Array.isArray(fastList) && fastList.length > 0) {
          setShowcaseProjects((prev) => (prev.length === 0 ? fastList : prev));
        }
      },
    }).then((storedShowcase) => {
      if (mounted && Array.isArray(storedShowcase)) {
        setShowcaseProjects((prev) =>
          JSON.stringify(prev) === JSON.stringify(storedShowcase) ? prev : storedShowcase
        );
      }
    });
    loadServiceImages((fastImgs) => {
      if (mounted && fastImgs) {
        setServiceImages((prev) =>
          JSON.stringify(prev) === JSON.stringify(fastImgs) ? prev : fastImgs
        );
      }
    }).then((storedServiceImgs) => {
      if (mounted && storedServiceImgs) {
        setServiceImages((prev) =>
          JSON.stringify(prev) === JSON.stringify(storedServiceImgs) ? prev : storedServiceImgs
        );
      }
    });
    loadBlogsState((fastBlogs) => {
      if (mounted && fastBlogs?.posts) {
        setBlogState((prev) =>
          JSON.stringify(prev) === JSON.stringify(fastBlogs) ? prev : fastBlogs
        );
      }
    }).then((storedBlogs) => {
      if (mounted && storedBlogs?.posts) {
        setBlogState((prev) =>
          JSON.stringify(prev) === JSON.stringify(storedBlogs) ? prev : storedBlogs
        );
      }
    });
    const onSynced = (e) => {
      const synced = e?.detail?.projects;
      if (mounted && Array.isArray(synced)) {
        setLatestProjects(synced);
      }
    };
    const onShowcaseUpdated = (e) => {
      const updated = e?.detail?.projects;
      if (mounted && Array.isArray(updated)) {
        setShowcaseProjects(updated);
      }
    };
    window.addEventListener('efive-projects-synced', onSynced);
    window.addEventListener('efive-showcase-updated', onShowcaseUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('efive-projects-synced', onSynced);
      window.removeEventListener('efive-showcase-updated', onShowcaseUpdated);
    };
  }, []);

  const refreshShowcaseProjects = useCallback(
    async ({ includeDrafts = activePage === 'admin' && isAdminSessionActive(), password = '' } = {}) => {
      const refreshed = await loadShowcaseProjects({ includeDrafts, password });
      if (Array.isArray(refreshed)) {
        setShowcaseProjects((prev) =>
          JSON.stringify(prev) === JSON.stringify(refreshed) ? prev : refreshed
        );
      }
      return refreshed;
    },
    [activePage]
  );

  // Real-time cross-tab BroadcastChannel + visibility/focus revalidation for live updates
  useEffect(() => {
    const revalidate = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void refreshShowcaseProjects();
    };
    const unsubscribeBroadcast = subscribeShowcaseUpdates(() => {
      void refreshShowcaseProjects();
    });
    window.addEventListener('focus', revalidate);
    document.addEventListener('visibilitychange', revalidate);
    const pollId =
      activePage !== 'admin' ? window.setInterval(revalidate, 25000) : 0;

    return () => {
      unsubscribeBroadcast();
      window.removeEventListener('focus', revalidate);
      document.removeEventListener('visibilitychange', revalidate);
      if (pollId) window.clearInterval(pollId);
    };
  }, [activePage, refreshShowcaseProjects]);

  useEffect(() => {
    let mounted = true;
    const includeDrafts = activePage === 'admin' && isAdminSessionActive();
    loadShowcaseProjects({ includeDrafts }).then((stored) => {
      if (mounted && Array.isArray(stored)) {
        setShowcaseProjects((prev) =>
          JSON.stringify(prev) === JSON.stringify(stored) ? prev : stored
        );
      }
    });
    if (activePage !== 'admin') return () => { mounted = false; };
    loadLatestProjects().then((stored) => {
      if (mounted && Array.isArray(stored)) {
        setLatestProjects(stored);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activePage]);

  const handleUpdateLatestProjects = useCallback(async (nextList, passwordOverride) => {
    setLatestProjects(nextList);
    const saved = await saveCloudProjects(nextList, passwordOverride);
    if (Array.isArray(saved?.projects)) {
      setLatestProjects(saved.projects);
    }
    return saved;
  }, []);

  const handleUpdateShowcaseProjects = useCallback(async (nextList, passwordOverride, options = {}) => {
    const saved = await saveShowcaseProjects(nextList, passwordOverride, options);
    if (Array.isArray(saved?.projects)) {
      setShowcaseProjects(saved.projects);
    }
    return saved;
  }, []);

  const publishedShowcaseProjects = useMemo(
    () => getDynamicPublishedProjects(showcaseProjects),
    [showcaseProjects]
  );

  const handleUpdateServiceImages = useCallback(async (nextMap, passwordOverride) => {
    setServiceImages(nextMap);
    const saved = await saveServiceImages(nextMap, passwordOverride);
    if (saved?.images) {
      setServiceImages(saved.images);
    }
    return saved;
  }, []);

  const handleUpdateBlogs = useCallback(async (nextPayload, passwordOverride) => {
    if (nextPayload?.posts) {
      setBlogState({
        categories: nextPayload.categories || DEFAULT_BLOG_CATEGORIES,
        posts: nextPayload.posts,
      });
    }
    const saved = await saveCloudBlogs(nextPayload, passwordOverride);
    if (saved?.posts) {
      setBlogState({
        categories: saved.categories || DEFAULT_BLOG_CATEGORIES,
        posts: saved.posts,
      });
    }
    return saved;
  }, []);

  useEffect(() => {
    const activeBlogPost =
      activePage === 'blogs' && activeBlogSlug
        ? (blogState.posts || []).find((p) => p.id === activeBlogSlug) || null
        : null;
    const activeShowcaseProject =
      activePage === 'project-detail' && activeProjectSlug
        ? publishedShowcaseProjects.find((p) => p.slug === activeProjectSlug || p.id === activeProjectSlug) || null
        : null;
    const activeSlug =
      activePage === 'blogs'
        ? activeBlogPost?.id || ''
        : activePage === 'project-detail'
          ? activeShowcaseProject?.slug || activeProjectSlug
          : '';
    const resolvedTitle = applyRouteSeo({
      page: activePage,
      activeBlogPost,
      activeShowcaseProject,
    });
    trackPageView({
      page: activePage,
      title: resolvedTitle,
      path: getRoutePath(activePage, activeSlug),
    });
  }, [activePage, activeBlogSlug, activeProjectSlug, blogState.posts, publishedShowcaseProjects]);

  useEffect(() => {
    const syncRoute = () => {
      const next = getRouteFromLocation();
      setActivePage(next.page);
      setActiveBlogSlug(next.blogSlug);
      setActiveProjectSlug(next.projectSlug);
      if (next.page !== 'home') {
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
    if (activePage !== 'home') return;

    const sections = document.querySelectorAll('section[id]');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { threshold: 0.3 }
    );
    sections.forEach((s) => obs.observe(s));

    const revealTargets = document.querySelectorAll(
      '.about-images, .about-text, .project-circle-item, .enquiry-card, .enquiry-sidebar'
    );
    revealTargets.forEach((el, idx) => {
      el.classList.add('reveal-modern');
      el.style.transitionDelay = `${Math.min((idx % 3) * 45, 90)}ms`;
    });

    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            window.setTimeout(() => {
              entry.target.style.transitionDelay = '0ms';
            }, 460);
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px 90px 0px' }
    );
    revealTargets.forEach((el) => revealObs.observe(el));

    // Pre-warm below-the-fold images cleanly during idle time
    let idleTimer = 0;
    let idleId = 0;
    const warmBelowFold = () => {
      const imgs = [
        serviceImages?.architecture || '/services/architecture-design.webp',
        serviceImages?.interiors || '/services/interior-design.webp',
        serviceImages?.vastu || '/services/vastu-design.webp',
        '/why-us/villa-showcase.jpg',
      ];
      imgs.forEach((src) => {
        const im = new Image();
        im.decoding = 'async';
        im.src = src;
      });
    };

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warmBelowFold, { timeout: 1100 });
    } else {
      idleTimer = window.setTimeout(warmBelowFold, 650);
    }

    return () => {
      obs.disconnect();
      revealObs.disconnect();
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (idleTimer) window.clearTimeout(idleTimer);
    };
  }, [activePage]);

  const openPage = useCallback((page, slug = '') => {
    setModal(null);
    setActivePage(page);
    setActiveBlogSlug(page === 'blogs' ? slug : '');
    setActiveProjectSlug(page === 'project-detail' ? slug : '');
    const targetUrl = getRoutePath(page, slug);
    const currentUrl = window.location.pathname + window.location.hash;
    if (currentUrl !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectBlogSlug = useCallback((slug = '') => {
    setActiveBlogSlug(slug);
    const targetUrl = getRoutePath('blogs', slug);
    const currentUrl = window.location.pathname + window.location.hash;
    if (currentUrl !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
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
      setActiveBlogSlug('');
      setActiveProjectSlug('');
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
    if (href === '#about-us' || href === '/about-us') {
      openPage('about-us');
    } else if (href === '#blogs' || href === '/blogs') {
      openPage('blogs');
    } else if (href === '#construction-calculator' || href === '/construction-calculator') {
      openPage('construction-calculator');
    } else if (href === '#vastu-calculator' || href === '/vastu-calculator') {
      openPage('vastu-calculator');
    } else if (href === '#admin' || href === '#admin-dashboard' || href === '/admin') {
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
        <Suspense fallback={<div className="section-pad container text-center">Loading…</div>}>
          {activePage === 'admin' && (
            <AdminDashboard
              projects={latestProjects}
              showcaseProjects={showcaseProjects}
              serviceImages={serviceImages}
              blogState={blogState}
              onUpdateProjects={handleUpdateLatestProjects}
              onUpdateShowcaseProjects={handleUpdateShowcaseProjects}
              onRefreshShowcaseProjects={refreshShowcaseProjects}
              onUpdateServiceImages={handleUpdateServiceImages}
              onUpdateBlogs={handleUpdateBlogs}
              onBackHome={() => openPage('home')}
              onViewLatestSection={() => navigateHomeSection('latest-projects')}
              onViewShowcaseSection={() => navigateHomeSection('latest-projects')}
              onViewProjectDetail={(proj) => openPage('project-detail', proj?.slug || proj?.id)}
              onViewServicesSection={() => navigateHomeSection('services')}
              onViewBlogsPage={() => openPage('blogs')}
            />
          )}

          {activePage === 'project-detail' && (
            <ProjectDetailPage
              projects={publishedShowcaseProjects}
              slug={activeProjectSlug}
              onSelectProject={(proj) => openPage('project-detail', proj?.slug || proj?.id)}
              onBackHome={() => navigateHomeSection('latest-projects')}
              onStartProject={(proj) => {
                setSelectedPackage('');
                setEnquiryPrefill({
                  projectType: proj?.projectType || proj?.category || '',
                  scope: proj?.scope || '',
                  notes: proj ? `Enquiry about ${proj.code}${proj.projectName && proj.projectName !== proj.code ? ` (${proj.projectName})` : ''}` : '',
                });
                navigateHomeSection('contact');
              }}
            />
          )}

          {activePage === 'about-us' && (
            <AboutUsPage
              onBackHome={() => openPage('home')}
              onSwitchPage={openPage}
              onStartProject={() => navigateHomeSection('contact')}
            />
          )}

          {activePage === 'blogs' && (
            <BlogsPage
              categories={blogState.categories}
              posts={blogState.posts}
              activeBlogSlug={activeBlogSlug}
              onSelectBlogSlug={handleSelectBlogSlug}
              onBackHome={() => openPage('home')}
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
        </Suspense>

        {activePage === 'home' && (
          <>
            <Hero onOpenPage={openPage} />
            <ProjectShowcase
              projects={publishedShowcaseProjects}
              onOpenProjectDetail={(proj) => openPage('project-detail', proj?.slug || proj?.id)}
            />
            <Services
              serviceImages={serviceImages}
              onOpenService={(data) => setModal({ type: 'service', data })}
              onOpenPage={openPage}
              onNavigateSection={navigateHomeSection}
            />
            <Projects onOpenProject={(data) => setModal({ type: 'project', data })} />
            <Process />
            <WhyChooseUs />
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

      {modal && (
        <Suspense fallback={null}>
          <DetailModal
            modal={modal}
            onClose={() => setModal(null)}
            onSelectPreset={handleSelectPreset}
            onNavigateLink={handleNavigateLink}
          />
        </Suspense>
      )}

      <WhatsAppFloat
        hidden={activePage === 'admin'}
        activePage={activePage}
        activeSection={activeSection}
      />
    </>
  );
}
