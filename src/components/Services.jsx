import { SERVICES } from '../data/studioData';

export default function Services({
  serviceImages = {},
  onOpenService,
}) {
  return (
    <section id="services" className="section-pad services-section">
      <div className="container">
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

        <div className="services-grid services-grid--minimal">
          {SERVICES.map((service) => {
            const imgSrc = serviceImages?.[service.id] || service.image;
            return (
              <article key={service.id} className="service-card service-card--minimal">
                <div className="service-media">
                  <img
                    src={imgSrc}
                    alt={`${service.title} — Efive Studio`}
                    decoding="async"
                  />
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
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
