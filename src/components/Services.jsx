import { SERVICES } from '../data/studioData';

export default function Services({ onOpenService, onOpenPage, onNavigateSection }) {
  const handleQuickAction = (action) => {
    if (!action) return;
    if (action.type === 'page' && onOpenPage) {
      onOpenPage(action.target);
    } else if (action.type === 'section' && onNavigateSection) {
      onNavigateSection(action.target);
    }
  };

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
          <div className="services-pillars-bar" aria-label="Core service highlights">
            <span><i className="fa fa-check-circle" /> GFC Precision</span>
            <span><i className="fa fa-check-circle" /> Locked BOQ Clarity</span>
            <span><i className="fa fa-check-circle" /> 81-Pada Vastu Harmony</span>
          </div>
        </div>

        <div className="services-grid services-grid--trio">
          {SERVICES.map((service) => (
            <article key={service.id} className="service-card service-card--modern">
              <div className="service-media">
                <img loading="lazy" src={service.image} alt={service.title} />
                <div className="service-media-scrim" />
                <span className="service-tag-pill">
                  <b>{service.num}</b> · {service.tag}
                </span>
                <div className="service-icon" aria-hidden="true">
                  <i className={`fa ${service.icon}`} />
                </div>
                <span className="service-deliverable-chip">
                  <i className="fa fa-layer-group" /> {service.deliverable}
                </span>
              </div>

              <div className="service-body">
                <div className="service-heading-row">
                  <h3>{service.title}</h3>
                </div>
                <p className="service-copy">{service.desc}</p>

                <div className="service-specs">
                  <div className="service-spec-item">
                    <span>Indicative Fee</span>
                    <strong>{service.cost}</strong>
                  </div>
                  <div className="service-spec-item">
                    <span>Design Timeline</span>
                    <strong>{service.timeline}</strong>
                  </div>
                </div>

                <ul className="service-highlights">
                  {service.points.slice(0, 3).map((pt) => (
                    <li key={pt}>
                      <i className="fa fa-check" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                <div className="service-actions">
                  <button
                    type="button"
                    className="btn-service-primary"
                    onClick={() => onOpenService(service)}
                  >
                    <span>Scope &amp; Deliverables</span>
                    <i className="fa fa-arrow-right" />
                  </button>
                  {service.quickAction && (
                    <button
                      type="button"
                      className="btn-service-secondary"
                      onClick={() => handleQuickAction(service.quickAction)}
                    >
                      <i className={`fa ${service.quickAction.icon}`} />
                      <span>{service.quickAction.label}</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
