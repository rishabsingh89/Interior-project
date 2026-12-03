import { useEffect, useRef } from 'react';

export default function WhyChooseUs() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let angle = 0.45;

    // Generate deterministic architectural skyline blocks
    const buildings = [];
    const gridSize = 7;
    for (let gx = -gridSize; gx <= gridSize; gx++) {
      for (let gz = -gridSize; gz <= gridSize; gz++) {
        const dist = Math.hypot(gx, gz);
        if (dist > gridSize + 0.4) continue;
        const seed = Math.abs(Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1;
        if (seed < 0.24) continue;
        const centerBoost = Math.max(0, 1 - dist / 5.6);
        const h = 28 + seed * 68 + centerBoost * 155;
        const w = 0.62 + (seed % 0.28);
        buildings.push({ gx, gz, w, h, seed });
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const project = (x, y, z, width, height, rot) => {
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const rx = x * cos - z * sin;
      const rz = x * sin + z * cos;
      const tilt = 0.42;
      const scale = Math.max(26, Math.min(width * 0.068, height * 0.095));
      const fov = 640 / (640 + rz * 20);
      const sx = width * 0.5 + rx * scale * fov;
      const sy = height * 0.86 + (rz * tilt - y * 0.115) * scale * fov;
      return { x: sx, y: sy, rz };
    };

    const drawFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      angle += 0.0018;

      // Ambient champagne-gold architectural glow
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.6, 16, w * 0.5, h * 0.6, Math.min(w, h) * 0.75);
      grad.addColorStop(0, 'rgba(200, 169, 110, 0.20)');
      grad.addColorStop(0.5, 'rgba(200, 169, 110, 0.07)');
      grad.addColorStop(1, 'rgba(7, 7, 9, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Perspective ground grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 0.85;
      for (let i = -8; i <= 8; i++) {
        const a = project(i * 1.2, 0, -9.6, w, h, angle);
        const b = project(i * 1.2, 0, 9.6, w, h, angle);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        const c = project(-9.6, 0, i * 1.2, w, h, angle);
        const d = project(9.6, 0, i * 1.2, w, h, angle);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // Painter's algorithm: sort back-to-front so 3D faces occlude properly
      const sorted = buildings
        .map((b) => {
          const cx = b.gx * 1.2;
          const cz = b.gz * 1.2;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const depth = cx * sin + cz * cos;
          return { ...b, cx, cz, depth };
        })
        .sort((a, b) => b.depth - a.depth);

      for (const b of sorted) {
        const hw = b.w * 0.52;
        const yTop = b.h * 0.48;

        const base = [
          project(b.cx - hw, 0, b.cz - hw, w, h, angle),
          project(b.cx + hw, 0, b.cz - hw, w, h, angle),
          project(b.cx + hw, 0, b.cz + hw, w, h, angle),
          project(b.cx - hw, 0, b.cz + hw, w, h, angle),
        ];
        const top = [
          project(b.cx - hw, yTop, b.cz - hw, w, h, angle),
          project(b.cx + hw, yTop, b.cz - hw, w, h, angle),
          project(b.cx + hw, yTop, b.cz + hw, w, h, angle),
          project(b.cx - hw, yTop, b.cz + hw, w, h, angle),
        ];

        const isHeroTower = b.h > 135;

        // Subtle dark glass volume fill for real 3D solidity
        ctx.fillStyle = isHeroTower ? 'rgba(22, 20, 17, 0.82)' : 'rgba(12, 13, 15, 0.78)';
        for (let k = 0; k < 4; k++) {
          const next = (k + 1) % 4;
          ctx.beginPath();
          ctx.moveTo(base[k].x, base[k].y);
          ctx.lineTo(base[next].x, base[next].y);
          ctx.lineTo(top[next].x, top[next].y);
          ctx.lineTo(top[k].x, top[k].y);
          ctx.closePath();
          ctx.fill();
        }

        // Roof plane
        ctx.fillStyle = isHeroTower ? 'rgba(200, 169, 110, 0.14)' : 'rgba(255, 255, 255, 0.04)';
        ctx.beginPath();
        ctx.moveTo(top[0].x, top[0].y);
        ctx.lineTo(top[1].x, top[1].y);
        ctx.lineTo(top[2].x, top[2].y);
        ctx.lineTo(top[3].x, top[3].y);
        ctx.closePath();
        ctx.fill();

        // Crisp wireframe edges
        ctx.strokeStyle = isHeroTower
          ? 'rgba(232, 203, 145, 0.85)'
          : b.h > 95
            ? 'rgba(255, 255, 255, 0.56)'
            : 'rgba(255, 255, 255, 0.30)';
        ctx.lineWidth = isHeroTower ? 1.35 : 0.9;

        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const next = (k + 1) % 4;
          ctx.moveTo(top[k].x, top[k].y);
          ctx.lineTo(top[next].x, top[next].y);
          ctx.moveTo(base[k].x, base[k].y);
          ctx.lineTo(top[k].x, top[k].y);
        }
        ctx.stroke();

        // Floor mullions on taller buildings
        if (b.h > 105) {
          const tiers = isHeroTower ? 4 : 2;
          ctx.strokeStyle = isHeroTower ? 'rgba(232, 203, 145, 0.34)' : 'rgba(255, 255, 255, 0.18)';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          for (let t = 1; t <= tiers; t++) {
            const yMid = (yTop * t) / (tiers + 1);
            const mid = [
              project(b.cx - hw, yMid, b.cz - hw, w, h, angle),
              project(b.cx + hw, yMid, b.cz - hw, w, h, angle),
              project(b.cx + hw, yMid, b.cz + hw, w, h, angle),
              project(b.cx - hw, yMid, b.cz + hw, w, h, angle),
            ];
            for (let k = 0; k < 4; k++) {
              const next = (k + 1) % 4;
              ctx.moveTo(mid[k].x, mid[k].y);
              ctx.lineTo(mid[next].x, mid[next].y);
            }
          }
          ctx.stroke();
        }
      }

      if (isInViewport) {
        animId = requestAnimationFrame(drawFrame);
      } else {
        animId = null;
      }
    };

    let isInViewport = false;
    let observer = null;

    const startLoop = () => {
      if (!animId) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          isInViewport = Boolean(entry?.isIntersecting);
          if (isInViewport) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { rootMargin: '150px 0px' }
      );
      observer.observe(canvas);
    } else {
      isInViewport = true;
      startLoop();
    }

    return () => {
      stopLoop();
      observer?.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section id="why-us" className="why-us-section">
      <div className="container why-us-split">
        <div className="why-us-content">
          <span className="why-us-eyebrow">The Efive Standard</span>
          <h2 className="why-us-heading">
            Why settle for ordinary when we build <em>Unmatched</em> Spaces?
          </h2>
          <h3 className="why-us-accent-title">Why choose us?</h3>
          <p className="why-us-copy">
            Driven by engineering discipline and a passion for enduring design, Efive Studio is the trusted
            partner for clients who expect more than surface aesthetics. From locked BOQ transparency to
            dedicated site supervision and turnkey handover, we build spaces that hold their value for decades.
          </p>

          <div className="why-us-pillars">
            <span><i className="fa fa-check" /> Locked BOQ Clarity</span>
            <span><i className="fa fa-check" /> Site-Supervised Craft</span>
            <span><i className="fa fa-check" /> On-Time Handover</span>
          </div>

          <a href="#contact" className="why-us-cta">
            Contact Us <i className="fa fa-arrow-right" />
          </a>
        </div>

        <div className="why-us-canvas-wrap" aria-hidden="true">
          <canvas ref={canvasRef} className="why-us-canvas" />
        </div>
      </div>
    </section>
  );
}
