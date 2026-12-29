import { Suspense, lazy, useEffect, useRef, useState } from 'react';

const LuxuryVilla3D = lazy(() => import('./LuxuryVilla3D'));

const EXPERIENCE_PILLARS = [
  'Architectural Design',
  'Interior Design',
  'Vastu Consultation',
];

export default function WhyChooseUs() {
  const sectionRef = useRef(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(
    () => typeof window !== 'undefined' && window.location.hash.toLowerCase() === '#why-us'
  );

  // Defer downloading Three.js & compiling WebGL shaders until the visitor scrolls near #why-us
  useEffect(() => {
    if (shouldLoad3D) return undefined;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoad3D(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad3D(true);
          observer.disconnect();
        }
      },
      { rootMargin: '700px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad3D]);

  return (
    <section id="why-us" ref={sectionRef} className="why-us-section">
      <div className="container why-us-split">
        <div className="why-us-content">
          <div className="why-us-eyebrow-row">
            <span className="why-us-eyebrow">The Efive Experience</span>
            <span className="why-us-eyebrow-line" aria-hidden="true" />
          </div>

          <h2 className="why-us-heading">
            Designing Spaces.<br />
            Creating <em>Experiences.</em>
          </h2>

          <h3 className="why-us-accent-title">
            Where Architecture Meets Lifestyle.
          </h3>

          <span className="why-us-rule" aria-hidden="true" />

          <p className="why-us-copy">
            Driven by creativity, technical expertise, and a passion for thoughtful design,
            Efive Studio is a modern architecture and design consultancy specializing in
            Architectural Design, Interior Design, and Vastu Consultation.
          </p>
          <p className="why-us-copy why-us-copy--second">
            We combine contemporary aesthetics, functional planning, and traditional design
            principles to create spaces that reflect your vision and lifestyle.
          </p>

          <div className="why-us-pillars">
            {EXPERIENCE_PILLARS.map((label) => (
              <span key={label}>
                <i className="fa fa-check" aria-hidden="true" /> {label}
              </span>
            ))}
          </div>

          <div className="why-us-actions">
            <a href="#services" className="why-us-cta">
              <span>Explore Our Services</span>
              <i className="fa fa-arrow-right" aria-hidden="true" />
            </a>
            <a href="#contact" className="why-us-link-contact">
              Contact Our Studio
            </a>
          </div>
        </div>

        <div className="why-us-canvas-wrap">
          {shouldLoad3D && (
            <Suspense fallback={null}>
              <LuxuryVilla3D />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  );
}
