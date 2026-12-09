import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

export default function ProjectShowcase({ projects = [], previewMode = false }) {
  const validProjects = useMemo(
    () =>
      Array.isArray(projects)
        ? projects.filter((p) => p && Array.isArray(p.images) && p.images.length > 0)
        : [],
    [projects]
  );

  const [activeProjectIdx, setActiveProjectIdx] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isCompactLayout, setIsCompactLayout] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 639 : false
  );
  const [landscapeFlags, setLandscapeFlags] = useState({});

  const sectionRef = useRef(null);
  const thumbsViewportRef = useRef(null);
  const thumbButtonRefs = useRef([]);
  const touchStartX = useRef(0);
  const isSectionVisibleRef = useRef(true);

  const projectCount = validProjects.length;
  const safeProjectIdx = projectCount > 0 ? activeProjectIdx % projectCount : 0;
  const currentProject = projectCount > 0 ? validProjects[safeProjectIdx] : null;
  const images = currentProject?.images || [];
  const imageCount = images.length;
  const safePhotoIdx = imageCount > 0 ? activePhotoIdx % imageCount : 0;
  const currentHero = imageCount > 0 ? images[safePhotoIdx] : null;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsCompactLayout(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const firstProjectId = validProjects[0]?.id || '';

  useEffect(() => {
    setActiveProjectIdx(0);
    setActivePhotoIdx(0);
  }, [firstProjectId]);

  useEffect(() => {
    if (safeProjectIdx !== activeProjectIdx) {
      setActiveProjectIdx(safeProjectIdx);
    }
  }, [safeProjectIdx, activeProjectIdx]);

  const handleImageLoad = useCallback((url, e) => {
    const img = e.currentTarget;
    if (!url || !img?.naturalWidth || !img?.naturalHeight) return;
    const wide = img.naturalWidth / img.naturalHeight >= 1.25;
    setLandscapeFlags((prev) => (prev[url] === wide ? prev : { ...prev, [url]: wide }));
  }, []);

  const jumpToSlide = useCallback((pIdx, iIdx) => {
    setActiveProjectIdx(pIdx);
    setActivePhotoIdx(iIdx);
  }, []);

  const handleAdvanceSlide = useCallback(() => {
    if (projectCount === 0 || imageCount === 0) return;

    if (safePhotoIdx + 1 < imageCount) {
      setActivePhotoIdx(safePhotoIdx + 1);
      return;
    }

    if (projectCount > 1) {
      setActiveProjectIdx((safeProjectIdx + 1) % projectCount);
      setActivePhotoIdx(0);
    } else {
      setActivePhotoIdx(0);
    }
  }, [projectCount, imageCount, safePhotoIdx, safeProjectIdx]);

  const handlePrevSlide = useCallback(() => {
    if (projectCount === 0 || imageCount === 0) return;

    if (safePhotoIdx > 0) {
      setActivePhotoIdx(safePhotoIdx - 1);
    } else if (projectCount > 1) {
      const prevProjIdx = (safeProjectIdx - 1 + projectCount) % projectCount;
      const prevProjImages = validProjects[prevProjIdx]?.images || [];
      setActiveProjectIdx(prevProjIdx);
      setActivePhotoIdx(Math.max(0, prevProjImages.length - 1));
    } else {
      setActivePhotoIdx(imageCount - 1);
    }
  }, [projectCount, imageCount, safePhotoIdx, safeProjectIdx, validProjects]);

  // Preload both immediate next & prev views so switching never stalls
  useEffect(() => {
    if (projectCount === 0 || imageCount === 0) return undefined;
    const urls = [];
    if (safePhotoIdx + 1 < imageCount) {
      urls.push(images[safePhotoIdx + 1]?.image);
    } else if (projectCount > 1) {
      urls.push(validProjects[(safeProjectIdx + 1) % projectCount]?.images?.[0]?.image);
    }
    if (safePhotoIdx > 0) {
      urls.push(images[safePhotoIdx - 1]?.image);
    }
    urls.filter(Boolean).forEach((url) => {
      const preloader = new Image();
      preloader.decoding = 'async';
      preloader.src = url;
    });
    return undefined;
  }, [projectCount, imageCount, safePhotoIdx, safeProjectIdx, images, validProjects]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isSectionVisibleRef.current = Boolean(entry?.isIntersecting);
      },
      { rootMargin: '150px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Auto-advance every 3 seconds when showcase is visible in viewport
  useEffect(() => {
    if (projectCount === 0 || imageCount === 0 || lightboxOpen) return undefined;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!isSectionVisibleRef.current) return;
      handleAdvanceSlide();
    }, 3000);
    return () => clearInterval(timer);
  }, [projectCount, imageCount, lightboxOpen, handleAdvanceSlide]);

  useEffect(() => {
    const viewport = thumbsViewportRef.current;
    const targetBtn = thumbButtonRefs.current[safePhotoIdx];
    if (!viewport || !targetBtn) return;
    if (viewport.scrollWidth <= viewport.clientWidth + 4) return;

    const targetLeft =
      targetBtn.offsetLeft - viewport.clientWidth / 2 + targetBtn.offsetWidth / 2;
    viewport.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [safePhotoIdx, safeProjectIdx, imageCount]);

  useEffect(() => {
    if (!lightboxOpen || imageCount === 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') handleAdvanceSlide();
      if (e.key === 'ArrowLeft') handlePrevSlide();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen, imageCount, handleAdvanceSlide, handlePrevSlide]);

  const activeIsWideLandscape = Boolean(currentHero?.image && landscapeFlags[currentHero.image]);
  const useTriptych = !isCompactLayout && imageCount >= 3 && !activeIsWideLandscape;
  const useDuet = !isCompactLayout && imageCount === 2 && !activeIsWideLandscape;

  const triptychSlides = useMemo(() => {
    if (!useTriptych) return [];
    const last = images[images.length - 1];
    const first = images[0];
    const second = images[1];
    return [
      { item: last, origIdx: images.length - 1, key: `pre-${last.id || 'last'}` },
      ...images.map((item, idx) => ({ item, origIdx: idx, key: `main-${item.id || idx}` })),
      { item: first, origIdx: 0, key: `post-0-${first.id || 'first'}` },
      { item: second, origIdx: 1, key: `post-1-${second.id || 'second'}` },
    ];
  }, [useTriptych, images]);

  if (projectCount === 0) {
    if (previewMode) return null;
    return (
      <section id="latest-projects" className="section-pad ps-section">
        <div className="container ps-container">
          <div className="ps-section-header">
            <div>
              <span className="section-label">Selected Works</span>
              <h2 className="section-title ps-title">
                Our Latest <em>Project</em>
              </h2>
            </div>
          </div>
          <div className="lp-empty-state">
            <i className="fa fa-layer-group" />
            <h3>No Projects Published Yet</h3>
            <p>Upload photos inside Admin Dashboard to display Project 01 here.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id={previewMode ? undefined : 'latest-projects'}
      className={previewMode ? 'ps-preview-wrap' : 'section-pad ps-section'}
    >
      <div className={previewMode ? 'ps-preview-inner' : 'container ps-container'}>
        {!previewMode && (
          <div className="ps-section-header">
            <div>
              <span className="section-label">Selected Works</span>
              <h2 className="section-title ps-title">
                Our Latest <em>Project</em>
              </h2>
            </div>

            <div className="ps-project-tabs" role="tablist" aria-label="Select featured project">
              {validProjects.map((proj, idx) => (
                <button
                  key={proj.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeProjectIdx}
                  className={`ps-project-tab ${idx === safeProjectIdx ? 'active' : ''}`}
                  onClick={() => jumpToSlide(idx, 0)}
                >
                  <span>{proj.code}</span>
                  <small>{proj.images.length} views</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {previewMode && projectCount > 1 && (
          <div className="ps-project-tabs ps-project-tabs--compact">
            {validProjects.map((proj, idx) => (
              <button
                key={proj.id}
                type="button"
                className={`ps-project-tab ${idx === safeProjectIdx ? 'active' : ''}`}
                onClick={() => jumpToSlide(idx, 0)}
              >
                <span>{proj.code}</span>
                <small>{proj.images.length} views</small>
              </button>
            ))}
          </div>
        )}

        <div className="ps-showcase-card">
          {/* Premier Full-Width Architectural Showcase Stage (Zero Corner Clutter) */}
          <div
            className="ps-hero-stage"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const diff = touchStartX.current - e.changedTouches[0].clientX;
              if (Math.abs(diff) > 40) {
                diff > 0 ? handleAdvanceSlide() : handlePrevSlide();
              }
            }}
          >
            <div key={currentProject.id} className="ps-hero-viewport ps-project-reveal">
              {useTriptych ? (
                <div
                  className="ps-triptych-track"
                  style={{
                    transform: `translate3d(-${safePhotoIdx * 33.333333}%, 0, 0)`,
                  }}
                >
                  {triptychSlides.map((slot, slotIndex) => {
                    const isCenter = slotIndex === safePhotoIdx + 1;
                    const isLeftFlank = slotIndex === safePhotoIdx;
                    const isRightFlank = slotIndex === safePhotoIdx + 2;
                    const isInWindow = isCenter || isLeftFlank || isRightFlank;

                    return (
                      <div
                        key={slot.key}
                        className={`ps-triptych-slide ${isCenter ? 'is-center' : 'is-side'}`}
                      >
                        <button
                          type="button"
                          className="ps-triptych-frame"
                          onClick={() => {
                            if (isCenter) {
                              setLightboxOpen(true);
                            } else if (isLeftFlank) {
                              handlePrevSlide();
                            } else if (isRightFlank) {
                              handleAdvanceSlide();
                            } else {
                              setActivePhotoIdx(slot.origIdx);
                            }
                          }}
                          aria-label={
                            isCenter
                              ? `View ${slot.item.label || currentProject.code} fullscreen`
                              : `Select ${slot.item.label || `view ${slot.origIdx + 1}`}`
                          }
                        >
                          <img
                            src={slot.item.image}
                            alt={`${currentProject.code} — ${slot.item.label || currentProject.subtitle}`}
                            className="ps-frame-img"
                            loading={isInWindow ? 'eager' : 'lazy'}
                            fetchPriority={isCenter ? 'high' : isInWindow ? 'auto' : 'low'}
                            onLoad={(e) => handleImageLoad(slot.item.image, e)}
                            decoding="async"
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : useDuet ? (
                <div className="ps-duet-grid">
                  {images.map((item, idx) => {
                    const isActive = idx === safePhotoIdx;
                    return (
                      <button
                        key={item.id || `${currentProject.id}-${idx}`}
                        type="button"
                        className={`ps-duet-frame ${isActive ? 'is-center' : 'is-side'}`}
                        onClick={() => {
                          if (isActive) {
                            setLightboxOpen(true);
                          } else {
                            setActivePhotoIdx(idx);
                          }
                        }}
                        aria-label={`View ${item.label || currentProject.code}`}
                      >
                        <img
                          src={item.image}
                          alt={`${currentProject.code} — ${item.label || currentProject.subtitle}`}
                          className="ps-frame-img"
                          loading={idx === safePhotoIdx || Math.abs(idx - safePhotoIdx) <= 1 ? 'eager' : 'lazy'}
                          fetchPriority={idx === safePhotoIdx ? 'high' : 'low'}
                          onLoad={(e) => handleImageLoad(item.image, e)}
                          decoding="async"
                        />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="ps-single-track"
                  style={{
                    transform: `translate3d(-${safePhotoIdx * 100}%, 0, 0)`,
                  }}
                >
                  {images.map((item, idx) => (
                    <div key={item.id || `${currentProject.id}-${idx}`} className="ps-single-slide">
                      <button
                        type="button"
                        className={`ps-single-frame ${activeIsWideLandscape ? 'is-wide' : ''}`}
                        onClick={() => setLightboxOpen(true)}
                        aria-label={`View ${item.label || currentProject.code} fullscreen`}
                      >
                        <img
                          src={item.image}
                          alt={`${currentProject.code} — ${item.label || currentProject.subtitle}`}
                          className="ps-frame-img"
                          loading={idx === safePhotoIdx || Math.abs(idx - safePhotoIdx) <= 1 ? 'eager' : 'lazy'}
                          fetchPriority={idx === safePhotoIdx ? 'high' : 'low'}
                          onLoad={(e) => handleImageLoad(item.image, e)}
                          decoding="async"
                        />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="ps-stage-arrow ps-stage-arrow--prev"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                handlePrevSlide();
              }}
            >
              <i className="fa fa-chevron-left" />
            </button>
            <button
              type="button"
              className="ps-stage-arrow ps-stage-arrow--next"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                handleAdvanceSlide();
              }}
            >
              <i className="fa fa-chevron-right" />
            </button>

            {!lightboxOpen && (
              <div
                key={`prog-${safeProjectIdx}-${safePhotoIdx}`}
                className="ps-progress-line"
                aria-hidden="true"
              />
            )}
          </div>

          {/* Center Double-Chevron Separator */}
          <div className="ps-chevron-divider" aria-hidden="true">
            <svg viewBox="0 0 32 24" width="20" height="15" fill="none">
              <path
                d="M5 4L16 13L27 4"
                stroke="#e8c67f"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5 12L16 21L27 12"
                stroke="#c8a96e"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Compact Bottom Thumbnail Strip */}
          <div className="ps-thumbs-bar">
            <div ref={thumbsViewportRef} className="ps-thumbs-viewport">
              <div className="ps-thumbs-track">
                {images.map((item, idx) => (
                  <button
                    key={item.id || `${currentProject.id}-${idx}`}
                    ref={(el) => {
                      thumbButtonRefs.current[idx] = el;
                    }}
                    type="button"
                    className={`ps-thumb-card ${idx === safePhotoIdx ? 'active' : ''}`}
                    onClick={() => jumpToSlide(safeProjectIdx, idx)}
                    aria-label={`View ${item.label || `photo ${idx + 1}`} of ${currentProject.code}`}
                  >
                    <div className="ps-thumb-media">
                      <img
                        src={item.image}
                        alt={item.label || `${currentProject.code} view ${idx + 1}`}
                        decoding="async"
                      />
                      {idx === 0 && <span className="ps-thumb-hero-dot">HERO</span>}
                    </div>
                    {item.label && <div className="ps-thumb-label">{item.label}</div>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {lightboxOpen && currentHero && (
        <div
          className="lp-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${currentProject.code} Fullscreen View`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="lp-lightbox-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lp-lightbox-close"
              aria-label="Close lightbox"
              onClick={() => setLightboxOpen(false)}
            >
              &times;
            </button>
            <img
              src={currentHero.image}
              alt={`${currentProject.code} — ${currentHero.label || currentProject.subtitle}`}
              className="lp-lightbox-img"
            />
            <div className="lp-lightbox-caption">
              <div>
                <strong>
                  {currentProject.code}
                  {currentHero.label ? ` · ${currentHero.label}` : ''}
                </strong>
                <span>
                  {currentProject.subtitle} · View {safePhotoIdx + 1} of {imageCount}
                </span>
              </div>
              <div className="lp-lightbox-nav">
                <button type="button" aria-label="Previous" onClick={handlePrevSlide}>
                  <i className="fa fa-chevron-left" />
                </button>
                <button type="button" aria-label="Next" onClick={handleAdvanceSlide}>
                  <i className="fa fa-chevron-right" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
