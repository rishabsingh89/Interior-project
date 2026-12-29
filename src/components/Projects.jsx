import { PROJECT_TYPES } from '../data/studioData';

export default function Projects({ onOpenProject }) {
  return (
    <section id="projects" className="section-pad project-types-section">
      <div className="container project-types-container">
        <div className="section-header project-types-header">
          <span className="section-label light">Architectural &amp; Interior Typologies</span>
          <h2 className="project-types-title">
            Types of <em>Projects</em> we deliver
          </h2>
          <p className="project-types-subtitle">
            Sixteen real-world architectural typologies engineered from concept GFC drawings to turnkey handover.
          </p>
        </div>

        <div className="project-circles-grid">
          {PROJECT_TYPES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="project-circle-item"
              onClick={() => onOpenProject(item)}
              aria-label={`View ${item.title} project details`}
            >
              <div className="project-circle-shell">
                <div className="project-circle-frame">
                  <img
                    src={item.image}
                    alt={`${item.title} architecture and interior project by Efive Studio`}
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                  />
                  <div className="project-circle-vignette" aria-hidden="true" />
                  <span className="project-circle-hover-cta" aria-hidden="true">
                    View Scope <i className="fa fa-arrow-right" />
                  </span>
                </div>
                <span className="project-circle-index" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>

              <div className="project-circle-caption">
                <h3>{item.title}</h3>
                <span className="project-circle-tag">{item.tag}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
