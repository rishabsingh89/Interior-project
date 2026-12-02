import { PROJECT_TYPES } from '../data/studioData';

export default function Projects({ onOpenProject }) {
  return (
    <section id="projects" className="section-pad project-types-section">
      <div className="container project-types-container">
        <div className="section-header">
          <h2 className="project-types-title">
            Types of <em>Projects</em> we deliver
          </h2>
        </div>

        <div className="project-circles-grid">
          {PROJECT_TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="project-circle-item"
              onClick={() => onOpenProject(item)}
              aria-label={`View ${item.title} project details`}
            >
              <div className="project-circle-frame project-circle-frame--medallion">
                <div className="project-circle-ring" />
                <div className="project-circle-overlay">
                  <i className={`fa ${item.icon || 'fa-building'} project-circle-icon`} aria-hidden="true" />
                  <span>{item.title}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
