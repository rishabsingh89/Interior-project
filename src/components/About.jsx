export default function About({ onOpenAboutUs }) {
  return (
    <section id="about" className="section-pad">
      <div className="container two-col reverse">
        <div
          role="button"
          tabIndex={0}
          className="about-images about-images--interactive"
          aria-label="Open About Us and Leadership Team page"
          onClick={onOpenAboutUs}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenAboutUs?.();
            }
          }}
        >
          <div className="ab-badge">
            <span className="badge-num">12</span>
            <span className="badge-text">Years of<br />Craft</span>
          </div>
          <span className="about-hover-pill">
            <i className="fa fa-users" /> About Us &amp; Team <i className="fa fa-arrow-right" />
          </span>
        </div>

        <div className="about-text">
          <p className="section-label">Who We Are</p>
          <h2 className="section-title">Crafting Stories Through Space &amp; Light</h2>
          <p className="body-text">
            At <strong>Efive Studio</strong>, we believe every space should balance architectural clarity with everyday warmth.
            Founded in 2014, our practice brings together architects, interior designers, and project engineers across
            Gurgaon, Noida, and Greater Noida to deliver spaces from concept through final handover.
          </p>
          <p className="body-text">
            Whether it is a 1,200 sq ft urban residence, a 22,000 sq ft corporate office, or a boutique hospitality retreat,
            we work with transparent Bills of Quantities (BOQ), milestone-linked billing, and single-point site accountability.
          </p>
          <ul className="about-list">
            <li><i className="fa fa-check" /> IGBC &amp; Climate-Responsive Design Standards</li>
            <li><i className="fa fa-check" /> Itemized BOQ &amp; Milestone-Based Billing</li>
            <li><i className="fa fa-check" /> Dedicated Site Engineer &amp; Weekly Progress Logs</li>
            <li><i className="fa fa-check" /> Photorealistic 3D Walkthrough Before Execution</li>
          </ul>
          <div className="about-cta-row mt-3">
            <button type="button" className="btn btn-dark" onClick={onOpenAboutUs}>
              About Us &amp; Team <i className="fa fa-arrow-right" />
            </button>
            <a href="#process" className="btn btn-outline-dark">
              See How We Work
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
