import { useState, useEffect, useRef } from 'react';
import { HERO_SLIDES } from '../data/studioData';

export default function Hero({ onOpenPage }) {
  const [current, setCurrent] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState(() => new Set([0, 1]));
  const touchStartX = useRef(0);

  // Warm remaining hero slides immediately after mount so 1s transitions have zero blank flash
  useEffect(() => {
    const warmTimer = setTimeout(() => {
      setLoadedSlides(new Set(HERO_SLIDES.map((_, idx) => idx)));
    }, 120);
    return () => clearTimeout(warmTimer);
  }, []);

  // Auto-advance every 1 second across all 5 architectural residences
  useEffect(() => {
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setCurrent((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 1000);
    return () => clearInterval(id);
  }, [current]);

  const goToSlide = (target) => {
    setLoadedSlides((prevSet) => {
      if (prevSet.has(target)) return prevSet;
      const nextSet = new Set(prevSet);
      nextSet.add(target);
      return nextSet;
    });
    setCurrent(target);
  };

  const prev = () => goToSlide((current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);

  const next = () => goToSlide((current + 1) % HERO_SLIDES.length);

  return (
    <section
      id="hero"
      onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const diff = touchStartX.current - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) diff > 0 ? next() : prev();
      }}
    >
      <div className="hero-slides">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.id}
            className={`slide ${idx === current ? 'active' : ''}`}
          >
            {loadedSlides.has(idx) && (
              <>
                {!slide.isLandscape && (
                  <img
                    src={slide.url}
                    alt=""
                    aria-hidden="true"
                    className="slide-ambient"
                    decoding="async"
                  />
                )}
                <img
                  src={slide.url}
                  alt={slide.caption}
                  className={`slide-img ${slide.isLandscape ? 'slide-img--wide' : 'slide-img--portrait'}`}
                  style={{ objectPosition: slide.position || 'center 55%' }}
                  loading="eager"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  decoding="async"
                />
              </>
            )}
          </div>
        ))}
      </div>
      <div className="hero-overlay" />

      <div className="hero-content--editorial">
        <h1 className="hero-title">
          Bespoke Architecture, Construction &amp;<br />
          Interior Projects — <em>Designed with Purpose,<br />Built to Last</em>
        </h1>
        <p className="hero-sub">
          At Efive Studio, every project is chosen with intent. We blend thoughtful architectural design,
          meticulous construction, and refined interiors to create spaces that are distinctive, functional, and enduring.
        </p>

        <div className="hero-actions">
          <a
            href="#construction-calculator"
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
            href="#vastu-calculator"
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
    </section>
  );
}
