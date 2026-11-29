import { PROCESS_STEPS } from '../data/studioData';

export default function Process() {
  const marqueeItems = [
    'Architecture',
    'Interior Design',
    'Turnkey Execution',
    '3D Visualization',
    'Resort Planning',
    'Itemized BOQ',
  ];

  return (
    <>
      <div className="marquee-strip">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span key={idx}>{item} &nbsp;—&nbsp;</span>
          ))}
        </div>
      </div>

      <section id="process" className="section-pad bg-dark-alt">
        <div className="container">
          <div className="section-header">
            <p className="section-label light">How We Work</p>
            <h2 className="section-title light">Our 5-Step Process</h2>
            <p className="section-desc light">
              A transparent, milestone-driven workflow from discovery call to handover.
            </p>
          </div>

          <div className="process-steps">
            {PROCESS_STEPS.map((step, idx) => (
              <div key={step.num} style={{ display: 'contents' }}>
                <div className="process-step">
                  <div className="step-num">{step.num}</div>
                  <div className="step-body">
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                  </div>
                </div>
                {idx < PROCESS_STEPS.length - 1 && <div className="process-connector" />}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
