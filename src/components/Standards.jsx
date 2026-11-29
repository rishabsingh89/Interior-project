import { STANDARDS } from '../data/studioData';

export default function Standards() {
  return (
    <section id="partners" className="section-pad bg-light">
      <div className="container">
        <p className="partners-label">Why Clients &amp; Commercial Teams Choose Efive Studio</p>
        <div className="standards-grid">
          {STANDARDS.map((item) => (
            <div key={item.title} className="standard-item">
              <i className={`fa ${item.icon}`} />
              <strong>{item.title}</strong>
              <span>{item.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
