const EXPERIENCE_PILLARS = [
  'Architectural Design',
  'Interior Design',
  'Vastu Consultation',
];

export default function WhyChooseUs() {
  return (
    <section id="why-us" className="why-us-section">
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
          <div className="villa-3d-stage">
            <div className="villa-2d-halo" aria-hidden="true" />
            <div className="villa-3d-orbit-ring" aria-hidden="true" />
            <div className="villa-3d-rotor">
              <div className="villa-3d-face villa-3d-face--front">
                <img
                  src="/why-us/villa-showcase.jpg"
                  alt="EFIVE Studio Modern Concrete, Timber and Glass Villa — Front Elevation"
                  className="villa-3d-img"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div className="villa-3d-face villa-3d-face--back">
                <img
                  src="/why-us/villa-showcase-back.jpg"
                  alt="EFIVE Studio Modern Concrete, Timber and Glass Villa — Rear Elevation"
                  className="villa-3d-img"
                  loading="eager"
                  decoding="async"
                />
              </div>
            </div>
            <div className="villa-2d-sheen" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
