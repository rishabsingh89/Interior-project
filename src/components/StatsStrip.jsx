import { useEffect, useRef, useState } from 'react';
import { STATS } from '../data/studioData';

function AnimatedCounter({ target }) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      obs.disconnect();
      const start = performance.now();
      const duration = 1500;
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setValue(Math.floor(eased * target));
        if (p < 1) requestAnimationFrame(tick);
        else setValue(target);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);

  return <span ref={ref} className="stat-number">{value}</span>;
}

export default function StatsStrip() {
  return (
    <section id="stats">
      <div className="stats-grid">
        {STATS.map((item) => (
          <div key={item.label} className="stat-item">
            <AnimatedCounter target={item.target} />
            <span className="stat-unit">{item.unit}</span>
            <p>{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
