import { useId, useState } from 'react';

const SCOPE_STYLES = `
.arch-model-root {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1200px;
  -webkit-perspective: 1200px;
  overflow: visible;
  user-select: none;
}

.arch-model-stage {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  transform-style: preserve-3d;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  animation: archGentleFloat 9s ease-in-out infinite;
}

.arch-model-ambient {
  position: absolute;
  inset: 4%;
  border-radius: 50%;
  background: radial-gradient(
    ellipse 64% 60% at 52% 48%,
    rgba(235, 224, 203, 0.16) 0%,
    rgba(200, 185, 160, 0.06) 48%,
    transparent 74%
  );
  pointer-events: none;
}

.arch-model-svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  filter: drop-shadow(0 26px 46px rgba(0, 0, 0, 0.48));
}

.arch-construction-sweep {
  animation: archDraftPulse 8s ease-in-out infinite;
}

.arch-sheen-band {
  animation: archSheenDrift 10s ease-in-out infinite;
}

@keyframes archGentleFloat {
  0%, 100% {
    transform: rotateY(-1.8deg) rotateX(0.8deg) translateY(0px);
  }
  50% {
    transform: rotateY(2deg) rotateX(-0.6deg) translateY(-4px);
  }
}

@keyframes archDraftPulse {
  0%, 100% {
    opacity: 0.68;
  }
  50% {
    opacity: 0.98;
  }
}

@keyframes archSheenDrift {
  0%, 100% {
    transform: translateX(-14px);
    opacity: 0.28;
  }
  50% {
    transform: translateX(14px);
    opacity: 0.52;
  }
}

@media (prefers-reduced-motion: reduce) {
  .arch-model-stage,
  .arch-construction-sweep,
  .arch-sheen-band {
    animation: none !important;
    transform: none !important;
  }
}
`;

export default function ArchitecturalArch({ className = '', style }) {
  const uid = useId().replace(/:/g, '');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [hovered, setHovered] = useState(false);

  const ids = {
    frontStone: `${uid}-front-stone`,
    sideStone: `${uid}-side-stone`,
    topBevel: `${uid}-top-bevel`,
    vaultRing1: `${uid}-vault-1`,
    vaultRing2: `${uid}-vault-2`,
    vaultRing3: `${uid}-vault-3`,
    vaultInner: `${uid}-vault-inner`,
    floorPlane: `${uid}-floor`,
    plinthTop: `${uid}-plinth-top`,
    plinthFace: `${uid}-plinth-face`,
    plinthSide: `${uid}-plinth-side`,
    groundShadow: `${uid}-ground-shadow`,
    stoneGrain: `${uid}-grain`,
    openingClip: `${uid}-open-clip`,
  };

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 6.5).toFixed(2)),
      ry: Number((nx * 8.5).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0 });
  };

  // True parallel-oblique 3D prism extruded by (-28, -18) into upper-left depth
  // Front wall: x = 166..486, y = 96..412 (center = 326, springY = 248)
  const springY = 248;
  const baseY = 412;

  return (
    <div
      className={`arch-model-root ${className}`.trim()}
      style={style}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <style>{SCOPE_STYLES}</style>
      <div className="arch-model-ambient" aria-hidden="true" />

      <div
        className="arch-model-stage"
        style={
          hovered
            ? {
                animation: 'none',
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(8px)`,
              }
            : undefined
        }
      >
        <svg
          viewBox="0 0 640 532"
          className="arch-model-svg"
          role="img"
          aria-label="Minimalist 3D limestone and stone architectural arch scale model with drafting construction lines"
        >
          <defs>
            {/* Subtle mineral travertine surface grain */}
            <filter id={ids.stoneGrain} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.68" numOctaves="3" seed="14" result="noise" />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.05 0"
                in="noise"
                result="softNoise"
              />
              <feComposite in="softNoise" in2="SourceGraphic" operator="atop" />
            </filter>

            {/* Primary monolith limestone front face */}
            <linearGradient id={ids.frontStone} x1="12%" y1="4%" x2="90%" y2="96%">
              <stop offset="0%" stopColor="#f7f4ec" />
              <stop offset="48%" stopColor="#e8e1d4" />
              <stop offset="100%" stopColor="#d2c9b8" />
            </linearGradient>

            {/* Left 3D oblique monolith return wall */}
            <linearGradient id={ids.sideStone} x1="0%" y1="0%" x2="100%" y2="92%">
              <stop offset="0%" stopColor="#c9c0b2" />
              <stop offset="60%" stopColor="#afa697" />
              <stop offset="100%" stopColor="#92897b" />
            </linearGradient>

            {/* Top roof cornice plane catching overhead gallery key light */}
            <linearGradient id={ids.topBevel} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dcd5c7" />
              <stop offset="58%" stopColor="#f5f1e8" />
              <stop offset="100%" stopColor="#faf8f3" />
            </linearGradient>

            {/* Recessed barrel-vault soffit bands */}
            <linearGradient id={ids.vaultRing1} x1="18%" y1="22%" x2="92%" y2="62%">
              <stop offset="0%" stopColor="#9b9285" />
              <stop offset="45%" stopColor="#cdc4b5" />
              <stop offset="82%" stopColor="#efe9dd" />
              <stop offset="100%" stopColor="#dcd3c4" />
            </linearGradient>

            <linearGradient id={ids.vaultRing2} x1="14%" y1="20%" x2="92%" y2="65%">
              <stop offset="0%" stopColor="#7e766a" />
              <stop offset="48%" stopColor="#b5ac9d" />
              <stop offset="84%" stopColor="#ded6c7" />
              <stop offset="100%" stopColor="#c6bdb0" />
            </linearGradient>

            <linearGradient id={ids.vaultRing3} x1="14%" y1="20%" x2="90%" y2="70%">
              <stop offset="0%" stopColor="#665f55" />
              <stop offset="54%" stopColor="#989082" />
              <stop offset="88%" stopColor="#c7beb0" />
              <stop offset="100%" stopColor="#aea596" />
            </linearGradient>

            {/* Dramatic deep recessed gallery sanctuary */}
            <linearGradient id={ids.vaultInner} x1="25%" y1="6%" x2="80%" y2="96%">
              <stop offset="0%" stopColor="#c4bcb0" />
              <stop offset="45%" stopColor="#a79e90" />
              <stop offset="100%" stopColor="#7e766a" />
            </linearGradient>

            {/* Recessed stone threshold floor inside arch tunnel */}
            <linearGradient id={ids.floorPlane} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#958c7e" />
              <stop offset="50%" stopColor="#cbc3b4" />
              <stop offset="100%" stopColor="#ebe5da" />
            </linearGradient>

            {/* Stepped architectural plinth gradients */}
            <linearGradient id={ids.plinthTop} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dbd4c7" />
              <stop offset="54%" stopColor="#f6f2ea" />
              <stop offset="100%" stopColor="#e5ded0" />
            </linearGradient>

            <linearGradient id={ids.plinthFace} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#b0a799" />
              <stop offset="42%" stopColor="#dad3c6" />
              <stop offset="100%" stopColor="#c7bfb0" />
            </linearGradient>

            <linearGradient id={ids.plinthSide} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a39a8c" />
              <stop offset="100%" stopColor="#857d70" />
            </linearGradient>

            <radialGradient id={ids.groundShadow} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(0,0,0,0.68)" />
              <stop offset="64%" stopColor="rgba(0,0,0,0.28)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </radialGradient>

            {/* Arch opening clip boundary */}
            <clipPath id={ids.openingClip}>
              <path d={`M 206 ${baseY} L 206 ${springY} A 120 120 0 0 1 446 ${springY} L 446 ${baseY} Z`} />
            </clipPath>
          </defs>

          {/* Contact shadow beneath stepped podium */}
          <ellipse cx="318" cy="480" rx="258" ry="22" fill={`url(#${ids.groundShadow})`} />

          {/* ── ARCHITECTURAL SKETCH & CAD DRAFTING CONSTRUCTION LINES ── */}
          <g
            className="arch-construction-sweep"
            fill="none"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {/* Central axis & datum horizon hairlines */}
            <line x1="326" y1="22" x2="326" y2="504" stroke="rgba(218, 210, 196, 0.52)" strokeWidth="0.85" strokeDasharray="5 4" />
            <line x1="64" y1={springY} x2="578" y2={springY} stroke="rgba(218, 210, 196, 0.44)" strokeWidth="0.8" strokeDasharray="4 4" />
            <line x1="56" y1="466" x2="584" y2="466" stroke="rgba(218, 210, 196, 0.38)" strokeWidth="0.8" />

            {/* Concentric compass & tangent arcs */}
            <path
              d="M 138 286 A 188 188 0 1 1 514 286"
              stroke="rgba(222, 212, 194, 0.42)"
              strokeWidth="0.8"
              strokeDasharray="3 5"
            />
            <path
              d="M 110 250 A 216 216 0 0 1 542 250"
              stroke="rgba(200, 169, 110, 0.46)"
              strokeWidth="0.75"
            />

            {/* Diagonal radial drafting rays (45° & 60° from springpoint) */}
            <line x1="326" y1={springY} x2="170" y2="92" stroke="rgba(214, 206, 190, 0.34)" strokeWidth="0.75" strokeDasharray="3 3" />
            <line x1="326" y1={springY} x2="482" y2="92" stroke="rgba(214, 206, 190, 0.34)" strokeWidth="0.75" strokeDasharray="3 3" />
            <line x1="326" y1={springY} x2="206" y2="44" stroke="rgba(200, 169, 110, 0.4)" strokeWidth="0.7" />
            <line x1="326" y1={springY} x2="446" y2="44" stroke="rgba(200, 169, 110, 0.4)" strokeWidth="0.7" />

            {/* Vertical tangent bounding sketch lines */}
            <line x1="166" y1="62" x2="166" y2="442" stroke="rgba(214, 206, 190, 0.34)" strokeWidth="0.75" strokeDasharray="3 4" />
            <line x1="486" y1="62" x2="486" y2="442" stroke="rgba(214, 206, 190, 0.34)" strokeWidth="0.75" strokeDasharray="3 4" />
            <line x1="126" y1="96" x2="528" y2="96" stroke="rgba(218, 210, 196, 0.46)" strokeWidth="0.8" />

            {/* Open compass intersections */}
            <circle cx="326" cy={springY} r="3.2" stroke="rgba(200, 169, 110, 0.72)" strokeWidth="0.9" />
            <circle cx="326" cy="128" r="2.4" stroke="rgba(240, 232, 216, 0.78)" strokeWidth="0.85" />
            <circle cx="206" cy={springY} r="2.2" stroke="rgba(222, 214, 198, 0.65)" strokeWidth="0.8" />
            <circle cx="446" cy={springY} r="2.2" stroke="rgba(222, 214, 198, 0.65)" strokeWidth="0.8" />
          </g>

          {/* ── STEPPED ARCHITECTURAL PLINTH (ALIGNED OBLIQUE 3D EXTRUSION) ── */}
          <g>
            {/* Bottom podium tier (front + top + left side) */}
            <polygon points="82,452 96,442 544,442 558,452" fill={`url(#${ids.plinthTop})`} />
            <polygon points="82,452 96,442 96,454 82,464" fill={`url(#${ids.plinthSide})`} />
            <rect x="82" y="452" width="476" height="12" rx="1.2" fill={`url(#${ids.plinthFace})`} />
            <line x1="82" y1="452" x2="558" y2="452" stroke="rgba(255,255,255,0.68)" strokeWidth="0.85" />

            {/* Middle terrace step */}
            <polygon points="108,438 122,428 518,428 532,438" fill={`url(#${ids.plinthTop})`} />
            <polygon points="108,438 122,428 122,438 108,448" fill={`url(#${ids.plinthSide})`} />
            <rect x="108" y="438" width="424" height="10" rx="1" fill={`url(#${ids.plinthFace})`} />
            <line x1="108" y1="438" x2="532" y2="438" stroke="rgba(255,255,255,0.68)" strokeWidth="0.85" />

            {/* Stylobate threshold slab supporting portal walls */}
            <polygon points="134,424 148,412 492,412 506,424" fill={`url(#${ids.plinthTop})`} />
            <polygon points="134,424 148,412 148,422 134,434" fill={`url(#${ids.plinthSide})`} />
            <rect x="134" y="424" width="372" height="10" rx="1" fill={`url(#${ids.plinthFace})`} />
            <line x1="134" y1="424" x2="506" y2="424" stroke="rgba(255,255,255,0.75)" strokeWidth="0.9" />
          </g>

          {/* ── 3D MONOLITH PORTAL WALLS & BARREL-VAULT TUNNEL ── */}
          <g>
            {/* Left oblique return wall + top roof plane (extruded cleanly -26, -18 up-left) */}
            <polygon
              points="140,78 166,96 166,412 140,394"
              fill={`url(#${ids.sideStone})`}
              filter={`url(#${ids.stoneGrain})`}
            />
            <polygon
              points="140,78 460,78 486,96 166,96"
              fill={`url(#${ids.topBevel})`}
              filter={`url(#${ids.stoneGrain})`}
            />

            {/* Recessed tunnel soffits & distant architectural sanctuary */}
            <g clipPath={`url(#${ids.openingClip})`}>
              {/* Shaded stone sanctuary backdrop */}
              <rect x="196" y="116" width="260" height="310" fill={`url(#${ids.vaultInner})`} />

              {/* Inner sanctuary subtle arched doorway & colonnade fins */}
              <path
                d="M 244 374 L 244 260 A 66 66 0 0 1 376 260 L 376 374 Z"
                fill="rgba(235, 228, 215, 0.42)"
                stroke="rgba(110, 102, 90, 0.45)"
                strokeWidth="0.85"
              />
              <rect x="291" y="198" width="4" height="176" fill="rgba(115, 106, 94, 0.28)" />
              <rect x="333" y="206" width="3" height="168" fill="rgba(115, 106, 94, 0.22)" />

              {/* Perspective tunnel floor */}
              <polygon points={`206,${baseY} 234,374 388,374 446,${baseY}`} fill={`url(#${ids.floorPlane})`} />

              {/* Floor joint perspective hairlines */}
              <line x1="252" y1={baseY} x2="270" y2="374" stroke="rgba(110, 100, 88, 0.35)" strokeWidth="0.7" />
              <line x1="308" y1={baseY} x2="308" y2="374" stroke="rgba(110, 100, 88, 0.35)" strokeWidth="0.7" />
              <line x1="364" y1={baseY} x2="346" y2="374" stroke="rgba(110, 100, 88, 0.35)" strokeWidth="0.7" />
              <line x1="414" y1={baseY} x2="374" y2="374" stroke="rgba(110, 100, 88, 0.35)" strokeWidth="0.7" />
              <line x1="220" y1="393" x2="418" y2="393" stroke="rgba(110, 100, 88, 0.32)" strokeWidth="0.7" />

              {/* Vault Rib Band 1 (Outer-to-Mid soffit depth) */}
              <path
                d={`M 206 ${baseY} L 206 ${springY} A 120 120 0 0 1 446 ${springY} L 446 ${baseY} L 428 400 L 428 ${springY + 2} A 106 106 0 0 0 216 ${springY + 2} L 216 400 Z`}
                fill={`url(#${ids.vaultRing1})`}
              />
              <path
                d={`M 216 400 L 216 ${springY + 2} A 106 106 0 0 1 428 ${springY + 2} L 428 400`}
                fill="none"
                stroke="rgba(95, 86, 75, 0.4)"
                strokeWidth="0.95"
              />

              {/* Vault Rib Band 2 */}
              <path
                d={`M 216 400 L 216 ${springY + 2} A 106 106 0 0 1 428 ${springY + 2} L 428 400 L 408 388 L 408 ${springY + 4} A 92 92 0 0 0 224 ${springY + 4} L 224 388 Z`}
                fill={`url(#${ids.vaultRing2})`}
              />
              <path
                d={`M 224 388 L 224 ${springY + 4} A 92 92 0 0 1 408 ${springY + 4} L 408 388`}
                fill="none"
                stroke="rgba(85, 76, 66, 0.44)"
                strokeWidth="0.9"
              />

              {/* Vault Rib Band 3 */}
              <path
                d={`M 224 388 L 224 ${springY + 4} A 92 92 0 0 1 408 ${springY + 4} L 408 388 L 388 374 L 388 ${springY + 6} A 78 78 0 0 0 232 ${springY + 6} L 232 374 Z`}
                fill={`url(#${ids.vaultRing3})`}
              />
              <path
                d={`M 232 374 L 232 ${springY + 6} A 78 78 0 0 1 388 ${springY + 6} L 388 374`}
                fill="none"
                stroke="rgba(75, 67, 58, 0.48)"
                strokeWidth="0.9"
              />

              {/* Radial soffit rib joints */}
              <line x1="256" y1="150" x2="270" y2="188" stroke="rgba(95, 86, 75, 0.34)" strokeWidth="0.75" />
              <line x1="326" y1="128" x2="314" y2="176" stroke="rgba(95, 86, 75, 0.34)" strokeWidth="0.75" />
              <line x1="396" y1="152" x2="366" y2="190" stroke="rgba(95, 86, 75, 0.34)" strokeWidth="0.75" />
              <line x1="434" y1="204" x2="386" y2="224" stroke="rgba(95, 86, 75, 0.34)" strokeWidth="0.75" />

              {/* Left jamb ambient occlusion shadow */}
              <rect x="206" y="128" width="18" height="284" fill="rgba(26, 22, 18, 0.22)" />

              {/* Subtle light sheen across vault */}
              <polygon
                className="arch-sheen-band"
                points="232,126 292,126 248,412 198,412"
                fill="rgba(255, 252, 244, 0.14)"
              />
            </g>

            {/* Primary Front Stone Monolith Facade */}
            <path
              d={`M 166 96 H 486 V ${baseY} H 446 V ${springY} A 120 120 0 0 0 206 ${springY} V ${baseY} H 166 Z`}
              fill={`url(#${ids.frontStone})`}
              filter={`url(#${ids.stoneGrain})`}
            />

            {/* Spandrel archivolt groove & highlight ring */}
            <path
              d={`M 192 ${baseY} V ${springY} A 134 134 0 0 1 460 ${springY} V ${baseY}`}
              fill="none"
              stroke="rgba(120, 112, 100, 0.42)"
              strokeWidth="1"
            />
            <path
              d={`M 197 ${baseY} V ${springY} A 129 129 0 0 1 455 ${springY} V ${baseY}`}
              fill="none"
              stroke="rgba(255, 253, 248, 0.72)"
              strokeWidth="0.85"
            />

            {/* Inner arch opening crisp stone bevel */}
            <path
              d={`M 206 ${baseY} V ${springY} A 120 120 0 0 1 446 ${springY} V ${baseY}`}
              fill="none"
              stroke="rgba(96, 88, 78, 0.62)"
              strokeWidth="1.2"
            />

            {/* Subtle ashlar stone horizontal joint seams */}
            <line x1="166" y1="170" x2="236" y2="170" stroke="rgba(124, 115, 103, 0.26)" strokeWidth="0.7" />
            <line x1="416" y1="170" x2="486" y2="170" stroke="rgba(124, 115, 103, 0.26)" strokeWidth="0.7" />
            <line x1="166" y1={springY} x2="206" y2={springY} stroke="rgba(124, 115, 103, 0.4)" strokeWidth="0.9" />
            <line x1="446" y1={springY} x2="486" y2={springY} stroke="rgba(124, 115, 103, 0.4)" strokeWidth="0.9" />
            <line x1="166" y1="330" x2="206" y2="330" stroke="rgba(124, 115, 103, 0.28)" strokeWidth="0.75" />
            <line x1="446" y1="330" x2="486" y2="330" stroke="rgba(124, 115, 103, 0.28)" strokeWidth="0.75" />

            {/* Crisp edge bevels between top / left / front faces */}
            <line x1="140" y1="78" x2="166" y2="96" stroke="rgba(255, 253, 248, 0.68)" strokeWidth="1" />
            <line x1="166" y1="96" x2="486" y2="96" stroke="rgba(255, 253, 248, 0.85)" strokeWidth="1.15" />
            <line x1="166" y1="96" x2="166" y2={baseY} stroke="rgba(255, 253, 248, 0.72)" strokeWidth="1.05" />
            <line x1="486" y1="96" x2="486" y2={baseY} stroke="rgba(110, 102, 90, 0.52)" strokeWidth="1.05" />
            <line x1="140" y1="78" x2="460" y2="78" stroke="rgba(255, 252, 245, 0.65)" strokeWidth="0.9" />
            <line x1="140" y1="78" x2="140" y2="394" stroke="rgba(118, 110, 98, 0.48)" strokeWidth="0.9" />
          </g>

          {/* ── FOREGROUND FINE ARCHITECTURAL SKETCH OVERLAY DETAILS ── */}
          <g fill="none" strokeLinecap="round" aria-hidden="true">
            {/* Corner drafting extension overshoot lines */}
            <line x1="140" y1="60" x2="140" y2="78" stroke="rgba(226, 218, 202, 0.62)" strokeWidth="0.8" />
            <line x1="486" y1="76" x2="486" y2="96" stroke="rgba(226, 218, 202, 0.62)" strokeWidth="0.8" />
            <line x1="486" y1="96" x2="514" y2="96" stroke="rgba(226, 218, 202, 0.62)" strokeWidth="0.8" />
            <line x1="120" y1="78" x2="140" y2="78" stroke="rgba(226, 218, 202, 0.54)" strokeWidth="0.8" />

            {/* Delicate vertical elevation tick scale on right (no text) */}
            <line x1="530" y1="96" x2="530" y2="464" stroke="rgba(210, 202, 186, 0.42)" strokeWidth="0.75" />
            <line x1="525" y1="96" x2="535" y2="96" stroke="rgba(200, 169, 110, 0.64)" strokeWidth="0.85" />
            <line x1="525" y1={springY} x2="535" y2={springY} stroke="rgba(200, 169, 110, 0.64)" strokeWidth="0.85" />
            <line x1="525" y1={baseY} x2="535" y2={baseY} stroke="rgba(200, 169, 110, 0.64)" strokeWidth="0.85" />
            <line x1="525" y1="464" x2="535" y2="464" stroke="rgba(200, 169, 110, 0.64)" strokeWidth="0.85" />

            {/* Bottom horizontal architectural gauge line */}
            <line x1="82" y1="488" x2="558" y2="488" stroke="rgba(210, 202, 186, 0.36)" strokeWidth="0.75" />
            <line x1="82" y1="483" x2="82" y2="493" stroke="rgba(200, 169, 110, 0.58)" strokeWidth="0.85" />
            <line x1="326" y1="483" x2="326" y2="493" stroke="rgba(200, 169, 110, 0.58)" strokeWidth="0.85" />
            <line x1="558" y1="483" x2="558" y2="493" stroke="rgba(200, 169, 110, 0.58)" strokeWidth="0.85" />

            {/* Crown keystone delicate arc sketch */}
            <path
              d="M 278 134 A 126 126 0 0 1 374 134"
              stroke="rgba(200, 169, 110, 0.54)"
              strokeWidth="0.8"
              strokeDasharray="2 3"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
