import { useState, useEffect, useRef, useCallback } from 'react';
import { SERVICES } from '../data/studioData';

const FORWARD_HOLD_MS = 2700; // 700ms forward + 2000ms hold
const RETURN_GAP_MS = 900; // 700ms return + 200ms delay before next card

export default function Services({
  serviceImages = {},
  onOpenService,
}) {
  const sectionRef = useRef(null);
  const lastHoveredRef = useRef(0);

  const [inView, setInView] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  );

  const [sequenceStep, setSequenceStep] = useState(0);
  const [phase, setPhase] = useState('active'); // 'active' | 'return'
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [cycleSeed, setCycleSeed] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const onVisibilityChange = () => {
      setIsPageHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReducedMotion(Boolean(e.matches));
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (!inView || isPageHidden || prefersReducedMotion || hoveredIndex !== null) {
      return undefined;
    }

    const delay = phase === 'active' ? FORWARD_HOLD_MS : RETURN_GAP_MS;
    const timer = window.setTimeout(() => {
      if (phase === 'active') {
        setPhase('return');
      } else {
        setSequenceStep((prev) => (prev + 1) % SERVICES.length);
        setPhase('active');
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [inView, isPageHidden, prefersReducedMotion, hoveredIndex, phase, sequenceStep, cycleSeed]);

  const handleCardMouseEnter = useCallback((idx) => {
    lastHoveredRef.current = idx;
    setHoveredIndex(idx);
  }, []);

  const handleCardMouseLeave = useCallback(() => {
    setHoveredIndex(null);
    setSequenceStep(lastHoveredRef.current);
    setPhase('return');
    setCycleSeed((n) => n + 1);
  }, []);

  const handleSelectIndicator = useCallback((idx) => {
    setHoveredIndex(null);
    setSequenceStep(idx);
    setPhase('active');
    setCycleSeed((n) => n + 1);
  }, []);

  const effectiveActiveIndex =
    hoveredIndex !== null
      ? hoveredIndex
      : !prefersReducedMotion && inView && phase === 'active'
        ? sequenceStep
        : -1;

  const hasActiveCard = effectiveActiveIndex !== -1;
  const indicatorActiveIndex =
    hoveredIndex !== null ? hoveredIndex : sequenceStep;
  const trailTargetIndex =
    hoveredIndex !== null
      ? hoveredIndex
      : phase === 'return'
        ? (sequenceStep + 1) % SERVICES.length
        : sequenceStep;

  return (
    <section
      id="services"
      ref={sectionRef}
      className={`section-pad services-section ${inView ? 'is-in-view' : 'is-paused'}`}
    >
      <div className="services-blueprint-bg" aria-hidden="true">
        <div className="services-blueprint-grid" />
        <div className="services-blueprint-lines" />
      </div>

      <div className="container services-container">
        <div className="section-header services-header">
          <p className="section-label">What We Do</p>
          <h2 className="section-title">
            Our Core <em>Services</em>
          </h2>
          <p className="section-desc">
            Three focused architectural disciplines — Architecture, Interior, and Vastu Design — engineered with
            transparent deliverables and single-studio accountability.
          </p>
        </div>

        <div className="services-stage">
          <div className="services-grid services-grid--minimal services-grid--cinematic">
            {SERVICES.map((service, idx) => {
              const imgSrc = serviceImages?.[service.id] || service.image;
              const isActive = effectiveActiveIndex === idx;
              const isSubdued = hasActiveCard && !isActive;

              return (
                <article
                  key={service.id}
                  className={`service-card service-card--minimal ${
                    isActive ? 'is-active' : ''
                  } ${isSubdued ? 'is-subdued' : ''}`}
                  style={{ '--card-enter-delay': `${idx * 110}ms` }}
                  onMouseEnter={() => handleCardMouseEnter(idx)}
                  onMouseLeave={handleCardMouseLeave}
                >
                  <span className="service-card-glow-border" aria-hidden="true" />
                  <span className="service-card-underglow" aria-hidden="true" />

                  <div className="service-card-inner">
                    <div className="service-media">
                      <img
                        src={imgSrc}
                        alt={`${service.title} — Efive Studio`}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="service-media-vignette" aria-hidden="true" />
                      <div className="service-icon" aria-hidden="true">
                        <i className={`fa ${service.icon}`} />
                      </div>
                    </div>

                    <div className="service-body">
                      <h3>{service.title}</h3>
                      <p className="service-copy">{service.desc}</p>

                      <button
                        type="button"
                        className="service-link"
                        onClick={() => onOpenService(service)}
                      >
                        <span>Scope &amp; Deliverables</span>
                        <i className="fa fa-arrow-right" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div
            className={`services-trail-rail ${phase === 'return' ? 'is-traveling' : ''}`}
            style={{ '--trail-index': trailTargetIndex }}
            aria-hidden="true"
          >
            <span className="services-trail-runner" />
          </div>

          <div
            className="services-nav-indicators"
            role="tablist"
            aria-label="Highlight core service"
          >
            {SERVICES.map((service, idx) => {
              const isCurrent = indicatorActiveIndex === idx;
              return (
                <button
                  key={service.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  className={`services-nav-pill ${isCurrent ? 'active' : ''}`}
                  onClick={() => handleSelectIndicator(idx)}
                >
                  <span className="services-nav-num">{service.num}</span>
                  <span className="services-nav-label">{service.title}</span>
                  <span
                    className={`services-nav-progress ${
                      isCurrent && inView && hoveredIndex === null && phase === 'active'
                        ? 'is-running'
                        : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
