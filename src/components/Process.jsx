import { useState } from 'react';
import { PROCESS_STEPS } from '../data/studioData';

export default function Process() {
  const [activeIdx, setActiveIdx] = useState(0);

  const marqueeItems = [
    'Architecture',
    'Interior Design',
    'Turnkey Execution',
    '3D Visualization',
    'Resort Planning',
    'Itemized BOQ',
  ];

  const activeStep = PROCESS_STEPS[activeIdx] || PROCESS_STEPS[0];
  const progressPercent =
    PROCESS_STEPS.length > 1 ? (activeIdx / (PROCESS_STEPS.length - 1)) * 100 : 100;

  return (
    <>
      <div className="marquee-strip">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span key={idx}>{item} &nbsp;—&nbsp;</span>
          ))}
        </div>
      </div>

      <section id="process" className="section-pad bg-dark-alt process-section">
        <div className="container process-container">
          <div className="section-header process-header">
            <p className="section-label light">How We Work</p>
            <h2 className="section-title light">
              Our 5-Step <em>Process</em>
            </h2>
            <p className="section-desc light">
              A transparent, milestone-driven workflow from discovery call to handover.
            </p>

            <div className="process-pillars" aria-label="Workflow commitments">
              <span>
                <i className="fa-solid fa-file-invoice" aria-hidden="true" /> Locked Itemized BOQ
              </span>
              <span>
                <i className="fa-solid fa-list-check" aria-hidden="true" /> Milestone-Linked Billing
              </span>
              <span>
                <i className="fa-solid fa-shield-halved" aria-hidden="true" /> 120-Point Handover QC
              </span>
            </div>
          </div>

          {/* Connected Desktop Progress Rail */}
          <div className="process-rail" aria-hidden="true">
            <div className="process-rail-track">
              <div
                className="process-rail-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {PROCESS_STEPS.map((step, idx) => (
              <button
                key={step.num}
                type="button"
                tabIndex={-1}
                className={`process-rail-node ${idx === activeIdx ? 'active' : ''} ${
                  idx < activeIdx ? 'completed' : ''
                }`}
                onClick={() => setActiveIdx(idx)}
              >
                <span>{step.num}</span>
              </button>
            ))}
          </div>

          {/* Structured 5-Stage Architectural Cards */}
          <div className="process-cards">
            {PROCESS_STEPS.map((step, idx) => {
              const isActive = idx === activeIdx;
              return (
                <article
                  key={step.num}
                  className={`process-card ${isActive ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                >
                  <div className="process-card-top">
                    <div className="process-card-meta">
                      <span className="process-step-badge">{step.num}</span>
                      <span className="process-phase-tag">{step.phase}</span>
                    </div>
                    <div className="process-icon-box" aria-hidden="true">
                      <i className={step.icon} />
                    </div>
                  </div>

                  <div className="process-card-body">
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                  </div>

                  <div className="process-card-footer">
                    <span className="process-deliv-label">Key Deliverables</span>
                    <ul className="process-deliv-list">
                      {step.deliverables.map((item) => (
                        <li key={item}>
                          <i className="fa-solid fa-check" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Interactive Stage Summary & CTA Bar */}
          <div className="process-cta-bar">
            <div className="process-cta-info">
              <span className="process-cta-stage">
                Stage {activeStep.num} · {activeStep.phase}
              </span>
              <strong>{activeStep.title}</strong>
              <p>Each milestone deliverables sign-off keeps timelines, quality, and budget transparent.</p>
            </div>
            <a href="#contact" className="btn btn-gold process-cta-btn">
              Start Your Project <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
