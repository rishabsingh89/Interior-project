import { useState, useEffect, useRef } from 'react';
import { HERO_SLIDES } from '../data/studioData';

const HERO_SLIDE_INTERVAL_MS = 3500;

export default function Hero({ onOpenPage }) {
  const [current, setCurrent] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState(() => new Set([0]));
  const heroRef = useRef(null);
  const touchStartX = useRef(0);
  const isHeroVisibleRef = useRef(true);
  const autoTimerRef = useRef(null);

  // Defer preloading Slide 1 until page idle after Hero LCP so first paint is never congested
  useEffect(() => {
    const warmNextOnly = () => {
      setLoadedSlides((prevSet) => {
        if (prevSet.has(1)) return prevSet;
        const nextSet = new Set(prevSet);
        nextSet.add(1);
        return nextSet;
      });
    };
    const timer = setTimeout(warmNextOnly, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Pre-warm the next slide shortly before transition without flooding initial load
  useEffect(() => {
    const upcoming = (current + 1) % HERO_SLIDES.length;
    setLoadedSlides((prevSet) => {
      if (prevSet.has(upcoming)) return prevSet;
      const nextSet = new Set(prevSet);
      nextSet.add(upcoming);
      return nextSet;
    });
  }, [current]);

  // Pause hero slide timer when scrolled out of view so scrolling stays silky-smooth
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isHeroVisibleRef.current = Boolean(entry?.isIntersecting);
      },
      { rootMargin: '120px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const restartAutoSlide = () => {
    if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    autoTimerRef.current = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!isHeroVisibleRef.current) return;
      setCurrent((prev) => (prev + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL_MS);
  };

  // Auto-advance every 3.5 seconds across all 5 architectural residences
  useEffect(() => {
    restartAutoSlide();
    return () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    };
  }, []);

  const goToSlide = (target) => {
    setLoadedSlides((prevSet) => {
      if (prevSet.has(target)) return prevSet;
      const nextSet = new Set(prevSet);
      nextSet.add(target);
      return nextSet;
    });
    setCurrent(target);
    restartAutoSlide();
  };

  const prev = () => goToSlide((current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);

  const next = () => goToSlide((current + 1) % HERO_SLIDES.length);

  return (
    <section
      id="hero"
      ref={heroRef}
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const diff = touchStartX.current - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) diff > 0 ? next() : prev();
      }}
    >
      <div className="hero-visual-stage">
        <div className="hero-slides">
          {HERO_SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className={`slide ${idx === current ? 'active' : ''}`}
            >
              {loadedSlides.has(idx) && (
                <picture>
                  {slide.desktopUrl && (
                    <source media="(min-width: 769px)" srcSet={slide.desktopUrl} type="image/webp" />
                  )}
                  <img
                    src={slide.url}
                    alt={slide.caption}
                    className="slide-img"
                    style={{
                      '--hero-pos-desktop': slide.desktopPosition || 'center 34%',
                      '--hero-pos-mobile': slide.mobilePosition || 'center center',
                    }}
                    loading="eager"
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    decoding="async"
                  />
                </picture>
              )}
            </div>
          ))}
        </div>
        <div className="hero-overlay" />

        <div className="slide-controls">
          <button className="slide-prev" onClick={prev} aria-label="Previous slide">
            <i className="fa fa-chevron-left" />
          </button>
          <div className="slide-dots">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                className={`slide-dot ${idx === current ? 'active' : ''}`}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => goToSlide(idx)}
              />
            ))}
          </div>
          <button className="slide-next" onClick={next} aria-label="Next slide">
            <i className="fa fa-chevron-right" />
          </button>
        </div>
      </div>

      <div className="hero-content--editorial">
        <h1 className="hero-title">
          Thoughtful Architecture, Interiors &amp; <em>Vastu</em>
        </h1>

        <div className="hero-actions">
          <a
            href="/construction-calculator"
            className="btn btn-hero-dark btn-hero-calc"
            onClick={(e) => {
              e.preventDefault();
              onOpenPage('construction-calculator');
            }}
          >
            <i className="fa fa-calculator" />
            <span>Construction Cost Calculator</span>
            <i className="fa fa-arrow-right hero-btn-arrow" />
          </a>
          <a
            href="/vastu-calculator"
            className="btn btn-outline-light btn-hero-calc btn-hero-vastu"
            onClick={(e) => {
              e.preventDefault();
              onOpenPage('vastu-calculator');
            }}
          >
            <i className="fa fa-compass" />
            <span>Consult for Vastu</span>
            <i className="fa fa-arrow-right hero-btn-arrow" />
          </a>
          <a
            href="https://www.efive.store/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-hero-calc btn-hero-furniture"
          >
            <i className="fa fa-couch" />
            <span>Buy Furniture</span>
            <i className="fa fa-arrow-right hero-btn-arrow" />
          </a>
        </div>
      </div>

      <div className="hero-scroll-hint">
        <span>Scroll</span>
        <div className="scroll-line" />
      </div>
    </section>
  );
}
