import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

export default function ProjectShowcase({ projects = [], previewMode = false }) {
  const validProjects = useMemo(
    () =>
      Array.isArray(projects)
        ? projects.filter((p) => p && Array.isArray(p.images) && p.images.length > 0)
        : [],
    [projects]
  );

  const allSlides = useMemo(() => {
    const flattened = [];
    validProjects.forEach((project, pIdx) => {
      project.images.forEach((image, iIdx) => {
        flattened.push({
          key: `${project.id || pIdx}-${image.id || iIdx}-${pIdx}-${iIdx}`,
          projectIdx: pIdx,
          photoIdx: iIdx,
          project,
          image,
        });
      });
    });
    return flattened;
  }, [validProjects]);

  const [activeProjectIdx, setActiveProjectIdx] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [trackSlideIdx, setTrackSlideIdx] = useState(0);
  const [animateTrack, setAnimateTrack] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const thumbsViewportRef = useRef(null);
  const thumbButtonRefs = useRef([]);
  const touchStartX = useRef(0);
  const wrapTimerRef = useRef(null);

  const projectCount = validProjects.length;
  const totalSlides = allSlides.length;
  const safeProjectIdx = projectCount > 0 ? activeProjectIdx % projectCount : 0;
  const currentProject = projectCount > 0 ? validProjects[safeProjectIdx] : null;
  const images = currentProject?.images || [];
  const imageCount = images.length;
  const safePhotoIdx = imageCount > 0 ? activePhotoIdx % imageCount : 0;
  const currentHero = imageCount > 0 ? images[safePhotoIdx] : null;

  const findGlobalSlideIndex = useCallback(
    (pIdx, iIdx) => {
      const idx = allSlides.findIndex((s) => s.projectIdx === pIdx && s.photoIdx === iIdx);
      return idx >= 0 ? idx : 0;
    },
    [allSlides]
  );

  const clearWrapLoop = useCallback(() => {
    if (wrapTimerRef.current) {
      clearTimeout(wrapTimerRef.current);
      wrapTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearWrapLoop, [clearWrapLoop]);

  useEffect(() => {
    if (safeProjectIdx !== activeProjectIdx) {
      setActiveProjectIdx(safeProjectIdx);
    }
  }, [safeProjectIdx, activeProjectIdx]);

  const jumpToSlide = useCallback(
    (pIdx, iIdx) => {
      clearWrapLoop();
      setAnimateTrack(true);
      setActiveProjectIdx(pIdx);
      setActivePhotoIdx(iIdx);
      setTrackSlideIdx(findGlobalSlideIndex(pIdx, iIdx));
    },
    [clearWrapLoop, findGlobalSlideIndex]
  );

  const handleAdvanceSlide = useCallback(() => {
    if (projectCount === 0 || imageCount === 0 || totalSlides === 0) return;
    clearWrapLoop();

    if (safePhotoIdx + 1 < imageCount) {
      const nextPhoto = safePhotoIdx + 1;
      setAnimateTrack(true);
      setActivePhotoIdx(nextPhoto);
      setTrackSlideIdx(findGlobalSlideIndex(safeProjectIdx, nextPhoto));
      return;
    }

    if (projectCount > 1 && safeProjectIdx + 1 < projectCount) {
      const nextProject = safeProjectIdx + 1;
      setAnimateTrack(true);
      setActiveProjectIdx(nextProject);
      setActivePhotoIdx(0);
      setTrackSlideIdx(findGlobalSlideIndex(nextProject, 0));
      return;
    }

    // Completed final image of final project: glide forward smoothly onto cloned slide 0, then reset invisibly
    if (totalSlides > 1) {
      setAnimateTrack(true);
      setActiveProjectIdx(0);
      setActivePhotoIdx(0);
      setTrackSlideIdx(totalSlides);

      wrapTimerRef.current = setTimeout(() => {
        setAnimateTrack(false);
        setTrackSlideIdx(0);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setAnimateTrack(true);
          });
        });
      }, 900);
    } else {
      setActivePhotoIdx(0);
      setTrackSlideIdx(0);
    }
  }, [
    projectCount,
    imageCount,
    totalSlides,
    clearWrapLoop,
    safePhotoIdx,
    safeProjectIdx,
    findGlobalSlideIndex,
  ]);

  const handlePrevSlide = useCallback(() => {
    if (projectCount === 0 || imageCount === 0 || totalSlides === 0) return;
    clearWrapLoop();
    setAnimateTrack(true);

    if (safePhotoIdx > 0) {
      const prevPhoto = safePhotoIdx - 1;
      setActivePhotoIdx(prevPhoto);
      setTrackSlideIdx(findGlobalSlideIndex(safeProjectIdx, prevPhoto));
    } else {
      const prevProjIdx = (safeProjectIdx - 1 + projectCount) % projectCount;
      const prevProjImages = validProjects[prevProjIdx]?.images || [];
      const prevPhoto = Math.max(0, prevProjImages.length - 1);
      setActiveProjectIdx(prevProjIdx);
      setActivePhotoIdx(prevPhoto);
      setTrackSlideIdx(findGlobalSlideIndex(prevProjIdx, prevPhoto));
    }
  }, [
    projectCount,
    imageCount,
    totalSlides,
    clearWrapLoop,
    safePhotoIdx,
    safeProjectIdx,
    validProjects,
    findGlobalSlideIndex,
  ]);

  // Auto-advance every 3 seconds through each view and across all projects smoothly
  useEffect(() => {
    if (projectCount === 0 || imageCount === 0 || isPaused || lightboxOpen) return undefined;
    const timer = setInterval(handleAdvanceSlide, 3000);
    return () => clearInterval(timer);
  }, [projectCount, imageCount, isPaused, lightboxOpen, handleAdvanceSlide]);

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

  const slidesWithClone = totalSlides > 1 ? [...allSlides, { ...allSlides[0], key: 'loop-clone-0' }] : allSlides;

  return (
    <section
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

        <div
          className="ps-showcase-card"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Clean Unobstructed Sliding Gallery Stage (Zero Overlays, Zero Crop/Blur) */}
          <div
            className="ps-hero-stage"
            role="button"
            tabIndex={0}
            aria-label={`View ${currentProject.code} fullscreen`}
            onClick={() => setLightboxOpen(true)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              const diff = touchStartX.current - e.changedTouches[0].clientX;
              if (Math.abs(diff) > 40) {
                diff > 0 ? handleAdvanceSlide() : handlePrevSlide();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setLightboxOpen(true);
              }
            }}
          >
            <div className="ps-hero-viewport">
              <div
                className="ps-hero-track"
                style={{
                  transform: `translate3d(-${trackSlideIdx * 100}%, 0, 0)`,
                  transition: animateTrack
                    ? 'transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'none',
                }}
              >
                {slidesWithClone.map((slide) => (
                  <div key={slide.key} className="ps-hero-slide">
                    <img
                      src={slide.image.image}
                      alt={`${slide.project.code} — ${slide.image.label || slide.project.subtitle}`}
                      className="ps-hero-img"
                      decoding="async"
                    />
                  </div>
                ))}
              </div>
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

            {!isPaused && !lightboxOpen && (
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
                        loading="lazy"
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
