import { useState, useEffect, useCallback, useRef } from 'react';

function getThumbVisibleCols(width, totalImages) {
  if (width >= 1100) return Math.min(6, Math.max(4, totalImages));
  if (width >= 640) return Math.min(4, Math.max(3, totalImages));
  return 2;
}

export default function ProjectShowcase({ projects = [], previewMode = false }) {
  const validProjects = Array.isArray(projects)
    ? projects.filter((p) => p && Array.isArray(p.images) && p.images.length > 0)
    : [];

  const [activeProjectIdx, setActiveProjectIdx] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [portraitByUrl, setPortraitByUrl] = useState({});
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  const thumbsViewportRef = useRef(null);
  const thumbButtonRefs = useRef([]);

  const projectCount = validProjects.length;
  const safeProjectIdx = projectCount > 0 ? activeProjectIdx % projectCount : 0;
  const currentProject = projectCount > 0 ? validProjects[safeProjectIdx] : null;
  const images = currentProject?.images || [];
  const imageCount = images.length;
  const safePhotoIdx = imageCount > 0 ? activePhotoIdx % imageCount : 0;
  const currentHero = imageCount > 0 ? images[safePhotoIdx] : null;
  const visibleCols = getThumbVisibleCols(windowWidth, imageCount || 4);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setActivePhotoIdx(0);
  }, [safeProjectIdx, projectCount]);

  useEffect(() => {
    if (safeProjectIdx !== activeProjectIdx) {
      setActiveProjectIdx(safeProjectIdx);
    }
  }, [safeProjectIdx, activeProjectIdx]);

  const handleAdvanceSlide = useCallback(() => {
    if (projectCount === 0 || imageCount === 0) return;
    if (safePhotoIdx + 1 < imageCount) {
      setActivePhotoIdx(safePhotoIdx + 1);
    } else if (projectCount > 1) {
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

  useEffect(() => {
    if (projectCount === 0 || imageCount === 0 || isPaused || lightboxOpen) return undefined;
    const timer = setInterval(handleAdvanceSlide, 5000);
    return () => clearInterval(timer);
  }, [projectCount, imageCount, isPaused, lightboxOpen, handleAdvanceSlide]);

  useEffect(() => {
    const viewport = thumbsViewportRef.current;
    const targetBtn = thumbButtonRefs.current[safePhotoIdx];
    if (!viewport || !targetBtn) return;

    const targetLeft =
      targetBtn.offsetLeft - viewport.clientWidth / 2 + targetBtn.offsetWidth / 2;
    viewport.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [safePhotoIdx, safeProjectIdx, visibleCols]);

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
    return null;
  }

  const heroUrl = currentHero?.image || '';
  const isHeroPortrait = Boolean(portraitByUrl[heroUrl]);

  const handleHeroImgLoad = (e) => {
    const img = e.currentTarget;
    if (!img || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    const portrait = ratio < 1.12;
    setPortraitByUrl((prev) =>
      prev[heroUrl] === portrait ? prev : { ...prev, [heroUrl]: portrait }
    );
  };

  return (
    <section
      id={previewMode ? undefined : 'project-portfolios'}
      className={previewMode ? 'ps-preview-wrap' : 'section-pad ps-section'}
    >
      <div className={previewMode ? 'ps-preview-inner' : 'container ps-container'}>
        {!previewMode && (
          <div className="ps-section-header">
            <div>
              <span className="section-label">Complete Project Walkthrough</span>
              <h2 className="section-title ps-title">
                Signature <em>Project Portfolios</em>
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
                  onClick={() => {
                    setActiveProjectIdx(idx);
                    setActivePhotoIdx(0);
                  }}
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
                onClick={() => {
                  setActiveProjectIdx(idx);
                  setActivePhotoIdx(0);
                }}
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
          {/* Large Featured Hero View */}
          <div
            className="ps-hero-stage"
            role="button"
            tabIndex={0}
            aria-label={`View ${currentProject.code} fullscreen`}
            onClick={() => setLightboxOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setLightboxOpen(true);
              }
            }}
          >
            {isHeroPortrait && (
              <img
                src={heroUrl}
                alt=""
                aria-hidden="true"
                className="ps-hero-bg-blur"
              />
            )}
            <img
              key={heroUrl}
              src={heroUrl}
              alt={`${currentProject.code} — ${currentHero?.label || currentProject.subtitle}`}
              className={`ps-hero-img ${isHeroPortrait ? 'ps-hero-img--contain' : 'ps-hero-img--cover'}`}
              onLoad={handleHeroImgLoad}
            />

            {/* Top-Left Diagonal Gold Corner Badge */}
            <div className="ps-corner-badge">
              <div className="ps-corner-bar" aria-hidden="true" />
              <div className="ps-corner-text">
                <h3>{currentProject.code}</h3>
                <span>{currentProject.subtitle}</span>
              </div>
            </div>

            {/* Top-Right Status & Quick Controls */}
            <div
              className="ps-hero-actions"
              onClick={(e) => e.stopPropagation()}
            >
              {currentHero?.label && (
                <span className="ps-view-pill">{currentHero.label}</span>
              )}
              <span className="ps-count-pill">
                {String(safePhotoIdx + 1).padStart(2, '0')} / {String(imageCount).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="ps-icon-btn"
                title={isPaused ? 'Resume 5s slide' : 'Pause auto-slide'}
                aria-label={isPaused ? 'Resume 5s slide' : 'Pause auto-slide'}
                onClick={() => setIsPaused((p) => !p)}
              >
                <i className={`fa ${isPaused ? 'fa-play' : 'fa-pause'}`} />
              </button>
              <button
                type="button"
                className="ps-icon-btn"
                title="Open fullscreen view"
                aria-label="Open fullscreen view"
                onClick={() => setLightboxOpen(true)}
              >
                <i className="fa fa-expand" />
              </button>
            </div>

            {/* Side Prev / Next Overlay Arrows */}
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
            <svg viewBox="0 0 32 24" width="24" height="18" fill="none">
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

          {/* Bottom Scrolling Thumbnail Strip */}
          <div className="ps-thumbs-bar">
            <div
              ref={thumbsViewportRef}
              className="ps-thumbs-viewport"
            >
              <div
                className="ps-thumbs-track"
                style={{ '--ps-cols': visibleCols }}
              >
                {images.map((item, idx) => (
                  <button
                    key={item.id || `${currentProject.id}-${idx}`}
                    ref={(el) => {
                      thumbButtonRefs.current[idx] = el;
                    }}
                    type="button"
                    className={`ps-thumb-card ${idx === safePhotoIdx ? 'active' : ''}`}
                    onClick={() => setActivePhotoIdx(idx)}
                    aria-label={`View ${item.label || `photo ${idx + 1}`} of ${currentProject.code}`}
                  >
                    <div className="ps-thumb-media">
                      <img src={item.image} alt={item.label || `${currentProject.code} view ${idx + 1}`} loading="lazy" />
                      {idx === 0 && <span className="ps-thumb-hero-dot">HERO</span>}
                    </div>
                    {item.label && (
                      <div className="ps-thumb-label">{item.label}</div>
                    )}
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
