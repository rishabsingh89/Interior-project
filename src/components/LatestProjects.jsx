import { useState, useEffect, useCallback, useRef } from 'react';

function getVisibleCount(width) {
  if (width >= 1024) return 4;
  if (width >= 640) return 2;
  return 1;
}

const EMPTY_SLOTS = ['01', '02', '03', '04'];

export default function LatestProjects({ projects }) {
  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCount(window.innerWidth) : 4
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [withTransition, setWithTransition] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const touchStartX = useRef(0);

  const count = projects.length;
  const canSlide = count > visibleCount;

  useEffect(() => {
    const onResize = () => {
      setVisibleCount(getVisibleCount(window.innerWidth));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setWithTransition(false);
    setSlideIndex(0);
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setWithTransition(true));
    });
    return () => cancelAnimationFrame(id);
  }, [count, visibleCount]);

  const handleNext = useCallback(() => {
    if (!canSlide) return;
    setWithTransition(true);
    setSlideIndex((prev) => (prev >= count ? count : prev + 1));
  }, [canSlide, count]);

  const handlePrev = useCallback(() => {
    if (!canSlide) return;
    if (slideIndex <= 0) {
      setWithTransition(false);
      setSlideIndex(count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
          setSlideIndex(count - 1);
        });
      });
    } else {
      setWithTransition(true);
      setSlideIndex((prev) => prev - 1);
    }
  }, [canSlide, count, slideIndex]);

  useEffect(() => {
    if (!canSlide || isPaused || lightboxIdx !== null) return;
    const timer = setInterval(() => {
      handleNext();
    }, 2600);
    return () => clearInterval(timer);
  }, [canSlide, isPaused, lightboxIdx, handleNext]);

  const handleTransitionEnd = () => {
    if (!canSlide) return;
    if (slideIndex >= count) {
      setWithTransition(false);
      setSlideIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setWithTransition(true));
      });
    }
  };

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % count);
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i - 1 + count) % count);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIdx, count]);

  const displayItems = canSlide
    ? [...projects, ...projects.slice(0, visibleCount)]
    : projects;

  const normalizedDot = count > 0 ? slideIndex % count : 0;

  return (
    <section id="latest-projects" className="section-pad lp-section">
      <div className="container lp-container">
        <div className="lp-header">
          <div className="lp-header-copy">
            <span className="section-label">Selected Works</span>
            <h2 className="section-title lp-title">
              Our Latest <em>Project</em>
            </h2>
          </div>
        </div>

        {count === 0 ? (
          <div className="lp-placeholder-grid">
            {EMPTY_SLOTS.map((slot) => (
              <div
                key={slot}
                className="lp-placeholder-card"
              >
                <div className="lp-placeholder-media">
                  <span className="lp-placeholder-num">{slot}</span>
                  <div className="lp-placeholder-icon">
                    <i className="fa fa-building" />
                  </div>
                  <strong>Project Showcase {slot}</strong>
                  <span>Gurgaon · Noida · Greater Noida</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div
              className="lp-viewport"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={(e) => {
                setIsPaused(true);
                touchStartX.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                const diff = touchStartX.current - e.changedTouches[0].clientX;
                if (Math.abs(diff) > 40) {
                  diff > 0 ? handleNext() : handlePrev();
                }
                setIsPaused(false);
              }}
            >
              <div
                className={`lp-track ${!canSlide ? 'lp-track--static' : ''}`}
                style={{
                  '--lp-visible': visibleCount,
                  transform: canSlide
                    ? `translateX(calc(-${slideIndex} * ((100% + var(--lp-gap)) / var(--lp-visible))))`
                    : 'none',
                  transition: withTransition
                    ? 'transform 1.15s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                    : 'none',
                }}
                onTransitionEnd={handleTransitionEnd}
              >
                {displayItems.map((item, idx) => {
                  const realIndex = idx % count;
                  return (
                    <article
                      key={`${item.id}-${idx}`}
                      className="lp-card lp-card--full"
                      onClick={() => setLightboxIdx(realIndex)}
                    >
                      <div className="lp-card-media lp-card-media--full">
                        <img
                          src={item.image}
                          alt={`Our Latest Project ${realIndex + 1}`}
                          loading="lazy"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div className="lp-controls-bar">
              <button
                type="button"
                className="lp-nav-btn"
                aria-label="Slide Left (Previous Project)"
                onClick={handlePrev}
                disabled={!canSlide}
              >
                <i className="fa fa-chevron-left" />
              </button>

              <div className="lp-indicators">
                <div className="lp-dots">
                  {projects.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`lp-dot ${normalizedDot === idx ? 'active' : ''}`}
                      aria-label={`Go to project ${idx + 1}`}
                      onClick={() => {
                        if (!canSlide) return;
                        setWithTransition(true);
                        setSlideIndex(idx);
                      }}
                    />
                  ))}
                </div>
                <span className="lp-counter">
                  {String(normalizedDot + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                </span>
                {canSlide && (
                  <button
                    type="button"
                    className="lp-pause-btn"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? 'Resume auto-slide' : 'Pause auto-slide'}
                  >
                    <i className={`fa ${isPaused ? 'fa-play' : 'fa-pause'}`} />
                  </button>
                )}
              </div>

              <button
                type="button"
                className="lp-nav-btn"
                aria-label="Slide Right (Next Project)"
                onClick={handleNext}
                disabled={!canSlide}
              >
                <i className="fa fa-chevron-right" />
              </button>
            </div>
          </>
        )}
      </div>

      {lightboxIdx !== null && projects[lightboxIdx] && (
        <div
          className="lp-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
        >
          <div className="lp-lightbox-box">
            <button
              type="button"
              className="lp-lightbox-close"
              aria-label="Close image preview"
              onClick={() => setLightboxIdx(null)}
            >
              &times;
            </button>
            <img
              src={projects[lightboxIdx].image}
              alt={`Our Latest Project ${lightboxIdx + 1}`}
              className="lp-lightbox-img"
            />
            <div className="lp-lightbox-caption">
              <div>
                <strong>Our Latest Project</strong>
                <span>
                  {String(lightboxIdx + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                </span>
              </div>
              {count > 1 && (
                <div className="lp-lightbox-nav">
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => setLightboxIdx((i) => (i - 1 + count) % count)}
                  >
                    <i className="fa fa-chevron-left" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setLightboxIdx((i) => (i + 1) % count)}
                  >
                    <i className="fa fa-chevron-right" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
