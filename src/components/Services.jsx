import { SERVICES } from '../data/studioData';

function ServiceArtwork({ id }) {
  if (id === 'architecture') {
    return (
      <svg className="service-artwork-svg" viewBox="0 0 400 240" fill="none" aria-hidden="true">
        <g stroke="rgba(200,169,110,0.22)" strokeWidth="1">
          <line x1="40" y1="0" x2="40" y2="240" />
          <line x1="120" y1="0" x2="120" y2="240" />
          <line x1="200" y1="0" x2="200" y2="240" />
          <line x1="280" y1="0" x2="280" y2="240" />
          <line x1="360" y1="0" x2="360" y2="240" />
          <line x1="0" y1="60" x2="400" y2="60" />
          <line x1="0" y1="120" x2="400" y2="120" />
          <line x1="0" y1="180" x2="400" y2="180" />
        </g>
        <path d="M95 190V98L195 58L295 98V190H95Z" stroke="#e8d5a8" strokeWidth="1.8" fill="rgba(200,169,110,0.08)" />
        <path d="M195 58V190M95 135H295M142 190V135M248 190V135" stroke="rgba(232,213,168,0.55)" strokeWidth="1.3" />
        <rect x="165" y="148" width="60" height="42" stroke="#97aa50" strokeWidth="1.6" fill="rgba(151,170,80,0.14)" />
        <line x1="64" y1="190" x2="336" y2="190" stroke="#c8a96e" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id === 'interiors') {
    return (
      <svg className="service-artwork-svg" viewBox="0 0 400 240" fill="none" aria-hidden="true">
        <path d="M70 42H330L290 95H110L70 42Z" stroke="rgba(200,169,110,0.35)" strokeWidth="1.2" fill="rgba(200,169,110,0.06)" />
        <path d="M110 95V178H290V95" stroke="#e8d5a8" strokeWidth="1.5" />
        <path d="M70 42V206M330 42V206M110 178L70 206M290 178L330 206" stroke="rgba(232,213,168,0.4)" strokeWidth="1.2" />
        <rect x="148" y="114" width="104" height="64" rx="2" stroke="rgba(151,170,80,0.75)" strokeWidth="1.4" fill="rgba(151,170,80,0.08)" />
        <line x1="200" y1="42" x2="200" y2="78" stroke="#c8a96e" strokeWidth="1.5" />
        <circle cx="200" cy="84" r="7" stroke="#e8d5a8" strokeWidth="1.6" fill="rgba(200,169,110,0.3)" />
        <rect x="135" y="160" width="130" height="22" rx="4" stroke="#e8d5a8" strokeWidth="1.4" fill="rgba(200,169,110,0.12)" />
      </svg>
    );
  }
  return (
    <svg className="service-artwork-svg" viewBox="0 0 400 240" fill="none" aria-hidden="true">
      <circle cx="200" cy="120" r="78" stroke="rgba(200,169,110,0.36)" strokeWidth="1.2" strokeDasharray="4 4" />
      <circle cx="200" cy="120" r="56" stroke="rgba(151,170,80,0.6)" strokeWidth="1.4" />
      <rect x="148" y="68" width="104" height="104" stroke="#e8d5a8" strokeWidth="1.5" fill="rgba(200,169,110,0.07)" />
      <line x1="183" y1="68" x2="183" y2="172" stroke="rgba(232,213,168,0.4)" strokeWidth="1" />
      <line x1="217" y1="68" x2="217" y2="172" stroke="rgba(232,213,168,0.4)" strokeWidth="1" />
      <line x1="148" y1="103" x2="252" y2="103" stroke="rgba(232,213,168,0.4)" strokeWidth="1" />
      <line x1="148" y1="137" x2="252" y2="137" stroke="rgba(232,213,168,0.4)" strokeWidth="1" />
      <polygon points="200,52 206,68 194,68" fill="#c8a96e" />
      <circle cx="200" cy="120" r="7" fill="#97aa50" />
    </svg>
  );
}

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
              <div className="service-media service-media--artwork">
                <ServiceArtwork id={service.id} />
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
