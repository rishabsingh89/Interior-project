export default function About() {
  return (
    <section id="about" className="section-pad">
      <div className="container two-col reverse">
        <div className="about-images">
          <img
            className="ab-img-main"
            loading="lazy"
            src="https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800&q=80"
            alt="Luxury living room designed by Efive Studio"
          />
          <img
            className="ab-img-accent"
            loading="lazy"
            src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=500&q=80"
            alt="Bespoke interior detail by Efive Studio"
          />
          <div className="ab-badge">
            <span className="badge-num">12</span>
            <span className="badge-text">Years of<br />Craft</span>
          </div>
        </div>

        <div className="about-text">
          <p className="section-label">Who We Are</p>
          <h2 className="section-title">Crafting Stories Through Space &amp; Light</h2>
          <p className="body-text">
            At <strong>Efive Studio</strong>, we believe every space should balance architectural clarity with everyday warmth.
            Founded in 2014, our practice brings together architects, interior designers, and project engineers to deliver
            spaces from concept through final handover.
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
          <a href="#process" className="btn btn-dark mt-3">See How We Work</a>
        </div>
      </div>
    </section>
  );
}
