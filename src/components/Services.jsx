import { SERVICES } from '../data/studioData';

export default function Services({ onOpenService }) {
  return (
    <section id="services" className="section-pad bg-light">
      <div className="container">
        <div className="section-header">
          <p className="section-label">What We Do</p>
          <h2 className="section-title">Our Core Services</h2>
          <p className="section-desc">
            Structured scopes for design-only, supervision, or full turnkey delivery — quoted transparently per project.
          </p>
        </div>

        <div className="services-grid">
          {SERVICES.map((service) => (
            <div key={service.id} className="service-card">
              <div className="service-icon"><i className={`fa ${service.icon}`} /></div>
              <img loading="lazy" src={service.image} alt={service.title} />
              <div className="service-body">
                <h3>{service.title}</h3>
                <p>{service.desc}</p>
                <button
                  type="button"
                  className="service-link"
                  onClick={() => onOpenService(service)}
                >
                  Scope &amp; Deliverables <i className="fa fa-arrow-right" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
