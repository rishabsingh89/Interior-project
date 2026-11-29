import { PACKAGES } from '../data/studioData';

export default function Pricing({ onSelectPackage }) {
  return (
    <section id="pricing" className="section-pad">
      <div className="container">
        <div className="section-header">
          <p className="section-label">Interior Design &amp; Execution</p>
          <h2 className="section-title">Transparent Interior Packages</h2>
          <p className="section-desc">
            Indicative per sq ft rates (carpet area) for residential &amp; commercial interiors.
            Architecture &amp; civil works are quoted separately per BOQ.
          </p>
        </div>

        <div className="pricing-grid">
          {PACKAGES.map((pkg) => (
            <div key={pkg.tier} className={`pricing-card ${pkg.featured ? 'featured' : ''}`}>
              {pkg.badge && <div className="pricing-badge">{pkg.badge}</div>}
              <div className="pricing-tier">{pkg.tier}</div>
              <div className="pricing-subtitle">{pkg.subtitle}</div>
              <div className="pricing-price">
                {pkg.price} <span>/sq ft</span>
              </div>
              <ul className="pricing-features">
                {pkg.features.map((feat) => (
                  <li key={feat.text} className={feat.included ? '' : 'muted'}>
                    <i className={`fa ${feat.included ? 'fa-check-circle' : 'fa-minus-circle'}`} />
                    {feat.text}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`btn btn-full ${pkg.featured ? 'btn-dark' : 'btn-outline-dark'}`}
                onClick={() => onSelectPackage(pkg.preset)}
              >
                Select {pkg.tier}
              </button>
            </div>
          ))}
        </div>

        <div className="pricing-footnote">
          <i className="fa fa-info-circle" />
          <p>
            <strong>Scope &amp; Commercials Note:</strong> Indicative rates apply to standard interior scopes
            (min. 1,000 sq ft carpet area). GST (18%), structural/civil construction, HVAC/automation hardware,
            and city-specific logistics are itemized transparently in your final BOQ prior to project sign-off.
          </p>
        </div>
      </div>
    </section>
  );
}
