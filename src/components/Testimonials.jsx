import { useState, useEffect, useRef } from 'react';
import { TESTIMONIALS } from '../data/studioData';

export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 2));
  const sliderRef = useRef(null);

  useEffect(() => {
    const onResize = () => {
      setStep(window.innerWidth < 768 ? 1 : 2);
      setIndex(0);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const maxIndex = Math.max(0, TESTIMONIALS.length - step);
  const cardWidth = sliderRef.current ? sliderRef.current.offsetWidth / step : 0;

  return (
    <section id="testimonials" className="section-pad bg-cream">
      <div className="container">
        <div className="section-header">
          <p className="section-label">Client Reviews</p>
          <h2 className="section-title">What Our Clients Say</h2>
          <p className="section-desc">
            Feedback from homeowners, founders, and hospitality operators we have partnered with.
          </p>
        </div>

        <div className="testimonial-slider" ref={sliderRef}>
          <div
            className="testi-track"
            style={{ transform: `translateX(-${index * cardWidth}px)` }}
          >
            {TESTIMONIALS.map((t) => (
              <div key={t.author} className="testi-card">
                <div className="testi-stars">★★★★★</div>
                <p className="testi-text">{t.text}</p>
                <div className="testi-author">
                  {t.avatar ? (
                    <img loading="lazy" src={t.avatar} alt={t.author} />
                  ) : (
                    <span className="testi-avatar-badge" aria-hidden="true">
                      {t.author.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </span>
                  )}
                  <div>
                    <strong>{t.author}</strong>
                    <span>{t.meta}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="testi-controls">
            <button
              className="testi-prev"
              aria-label="Previous review"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              <i className="fa fa-chevron-left" />
            </button>
            <div className="testi-dots">
              {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
                <button
                  key={idx}
                  className={`testi-dot ${idx === index ? 'active' : ''}`}
                  aria-label={`Review page ${idx + 1}`}
                  onClick={() => setIndex(idx)}
                />
              ))}
            </div>
            <button
              className="testi-next"
              aria-label="Next review"
              onClick={() => setIndex((i) => Math.min(maxIndex, i + 1))}
            >
              <i className="fa fa-chevron-right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
