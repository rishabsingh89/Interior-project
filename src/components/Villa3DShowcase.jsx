import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const LOOP_DURATION_SEC = 10.0;

/** Generate subtle architectural concrete albedo texture on an offscreen canvas. */
function createConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#cfc9bf';
  ctx.fillRect(0, 0, 512, 512);

  // Micro aggregate mineral variation
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const alpha = Math.random() * 0.055;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,252,246,${alpha})` : `rgba(45,42,38,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle architectural slab panel joints
  ctx.strokeStyle = 'rgba(72, 68, 62, 0.16)';
  ctx.lineWidth = 2;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Generate warm honey teak wood slat texture for cantilevered ceiling soffits. */
function createTimberTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 16;
  const pw = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shade = ((p * 17) % 15) - 7;
    ctx.fillStyle = `rgb(${142 + shade}, ${94 + Math.round(shade * 0.7)}, ${59 + Math.round(shade * 0.5)})`;
    ctx.fillRect(p * pw, 0, pw - 1.5, 512);
    ctx.fillStyle = 'rgba(28, 16, 8, 0.35)';
    ctx.fillRect((p + 1) * pw - 1.5, 0, 1.5, 512);

    // Fine wood grain lines
    ctx.strokeStyle = 'rgba(55, 32, 16, 0.14)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 6; g++) {
      const gx = p * pw + ((g + 1) * pw) / 7;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + Math.sin(g) * 2, 512);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build an in-memory warm dusk studio reflection environment so glass panes reflect naturally. */
function createStudioEnvTexture(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y * 0.5 + 0.5;
          vec3 dark = vec3(0.03, 0.03, 0.04);
          vec3 warm = vec3(0.55, 0.40, 0.22);
          vec3 sky = vec3(0.10, 0.12, 0.15);
          vec3 col = mix(dark, warm, smoothstep(0.32, 0.54, h));
          col = mix(col, sky, smoothstep(0.58, 0.92, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(sphere);
  const envTarget = pmrem.fromScene(envScene, 0.04);
  sphere.geometry.dispose();
  sphere.material.dispose();
  pmrem.dispose();
  return envTarget;
}

export default function Villa3DShowcase({ className = '' }) {
  const containerRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    if (!renderer.getContext()) {
      setWebglFailed(true);
      return undefined;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const getIsMobile = () => (container.clientWidth || window.innerWidth) < 720;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.className = 'why-us-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const envTarget = createStudioEnvTexture(renderer);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(36, 1.35, 0.25, 80);

    const disposables = [];
    const track = (item) => {
      disposables.push(item);
      return item;
    };

    const concreteTex = track(createConcreteTexture());
    const timberTex = track(createTimberTexture());

    // ─── SHARED ARCHITECTURAL MATERIALS ───
    const matConcrete = track(new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0xd9d3c9,
      roughness: 0.72,
      metalness: 0.05,
    }));
    const matPlinth = track(new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0xe3ddd2,
      roughness: 0.62,
      metalness: 0.06,
    }));
    const matTimber = track(new THREE.MeshStandardMaterial({
      map: timberTex,
      color: 0xc89a70,
      roughness: 0.56,
      metalness: 0.04,
    }));
    const matDarkBronze = track(new THREE.MeshStandardMaterial({
      color: 0x191817,
      roughness: 0.34,
      metalness: 0.65,
    }));
    const matLouver = track(new THREE.MeshStandardMaterial({
      color: 0x2a231d,
      roughness: 0.42,
      metalness: 0.45,
    }));
    const matGlass = track(new THREE.MeshPhysicalMaterial({
      color: 0xdbe6ef,
      transparent: true,
      opacity: 0.28,
      roughness: 0.06,
      metalness: 0.12,
      reflectivity: 0.92,
      ior: 1.5,
      depthWrite: false,
    }));
    const matStepStone = track(new THREE.MeshStandardMaterial({
      color: 0x2d2e30,
      roughness: 0.76,
      metalness: 0.08,
    }));
    const matInteriorWall = track(new THREE.MeshStandardMaterial({
      color: 0xb79b78,
      emissive: 0x5c3c1b,
      emissiveIntensity: 0.38,
      roughness: 0.68,
    }));
    const matInteriorFloor = track(new THREE.MeshStandardMaterial({
      color: 0x9c8c77,
      emissive: 0x3b2611,
      emissiveIntensity: 0.22,
      roughness: 0.48,
    }));
    const matSofa = track(new THREE.MeshStandardMaterial({
      color: 0xe2d8c8,
      emissive: 0x2c1d0c,
      emissiveIntensity: 0.16,
      roughness: 0.85,
    }));
    const matWarmGlow = track(new THREE.MeshStandardMaterial({
      color: 0xffe4ad,
      emissive: 0xffc978,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }));
    const matGoldArc = track(new THREE.MeshStandardMaterial({
      color: 0xefd396,
      emissive: 0xc8a96e,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.85,
    }));
    const matFoliageDeep = track(new THREE.MeshStandardMaterial({
      color: 0x3f5e34,
      emissive: 0x16240c,
      emissiveIntensity: 0.22,
      roughness: 0.82,
    }));
    const matFoliageLight = track(new THREE.MeshStandardMaterial({
      color: 0x6b8c48,
      emissive: 0x2d3a12,
      emissiveIntensity: 0.24,
      roughness: 0.78,
    }));
    const matBark = track(new THREE.MeshStandardMaterial({
      color: 0x3a2e25,
      roughness: 0.9,
    }));

    const villaRoot = new THREE.Group();
    scene.add(villaRoot);

    const addBox = (parent, w, h, d, mat, x, y, z, shadow = true) => {
      const geo = track(new THREE.BoxGeometry(w, h, d));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // ─── 1. STAGE REFLECTION & CURVED ILLUMINATED PLINTH ───
    const floorMat = track(new THREE.MeshStandardMaterial({
      color: 0x060608,
      roughness: 0.34,
      metalness: 0.45,
    }));
    const stageFloor = new THREE.Mesh(track(new THREE.CircleGeometry(14, 64)), floorMat);
    stageFloor.rotation.x = -Math.PI / 2;
    stageFloor.position.y = -0.02;
    stageFloor.receiveShadow = true;
    villaRoot.add(stageFloor);

    const plinthGeo = track(new THREE.CylinderGeometry(1, 1.015, 0.26, 72));
    const plinth = new THREE.Mesh(plinthGeo, matPlinth);
    plinth.scale.set(5.9, 1, 3.35);
    plinth.position.set(0, 0.13, 0.15);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    villaRoot.add(plinth);

    // Recessed warm LED glow rim beneath top lip of curved plinth
    const ledRingGeo = track(new THREE.TorusGeometry(1.004, 0.014, 10, 96));
    const ledRing = new THREE.Mesh(ledRingGeo, matWarmGlow);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.scale.set(5.88, 3.34, 1);
    ledRing.position.set(0, 0.22, 0.15);
    villaRoot.add(ledRing);

    // Dark basalt soil garden apron inside plinth
    const soilGeo = track(new THREE.CylinderGeometry(1, 1, 0.06, 64));
    const soil = new THREE.Mesh(soilGeo, matDarkBronze);
    soil.scale.set(5.6, 1, 3.05);
    soil.position.set(0, 0.265, 0.15);
    soil.receiveShadow = true;
    villaRoot.add(soil);

    // ─── 2. STEPS, TRAVERTINE PORCH & REAR WATER COURT ───
    addBox(villaRoot, 8.75, 0.12, 4.15, matInteriorFloor, 0.05, 0.33, -0.08);
    // Front entry steps
    addBox(villaRoot, 3.8, 0.08, 0.55, matStepStone, 0.35, 0.30, 2.15);
    addBox(villaRoot, 3.5, 0.07, 0.48, matStepStone, 0.35, 0.22, 2.48);
    addBox(villaRoot, 3.25, 0.06, 0.44, matStepStone, 0.35, 0.14, 2.78);
    addBox(villaRoot, 3.1, 0.025, 0.04, matWarmGlow, 0.35, 0.19, 2.66, false);
    // Rear patio deck steps & subtle reflecting water basin on back side
    addBox(villaRoot, 3.8, 0.08, 0.52, matStepStone, 0.4, 0.30, -2.25);
    addBox(villaRoot, 3.5, 0.07, 0.46, matStepStone, 0.4, 0.22, -2.56);
    addBox(villaRoot, 3.1, 0.025, 0.04, matWarmGlow, 0.4, 0.19, -2.42, false);
    addBox(villaRoot, 3.2, 0.04, 0.85, matGlass, -2.15, 0.30, -2.38, false);

    // ─── 3. GROUND FLOOR 360° GLAZED PAVILION & LIVING INTERIOR ───
    const gfFloorY = 0.39;
    const gfCeilingY = 3.02;

    // Structural architectural concrete side wings & interior feature piers (open front + back sightlines)
    addBox(villaRoot, 0.28, 2.65, 3.6, matConcrete, -4.18, 1.72, -0.15);
    addBox(villaRoot, 0.28, 2.65, 3.6, matConcrete, 4.2, 1.72, -0.15);
    addBox(villaRoot, 1.45, 2.65, 0.28, matInteriorWall, -3.35, 1.72, -1.86);
    addBox(villaRoot, 1.15, 2.65, 0.28, matInteriorWall, 3.55, 1.72, -1.86);
    addBox(villaRoot, 0.45, 2.65, 0.55, matInteriorWall, -1.55, 1.72, -0.35);

    // Warm interior glowing architectural cove strips visible from front & rear
    addBox(villaRoot, 0.07, 2.45, 0.07, matWarmGlow, -1.32, 1.65, -0.35, false);
    addBox(villaRoot, 0.07, 2.45, 0.07, matWarmGlow, 2.95, 1.65, -1.78, false);

    // Interior furniture visible through front, side & rear glazing
    const gfInterior = new THREE.Group();
    villaRoot.add(gfInterior);
    addBox(gfInterior, 3.2, 0.03, 2.2, matConcrete, 0.85, gfFloorY + 0.015, -0.05, false);
    addBox(gfInterior, 2.35, 0.36, 0.82, matSofa, 1.1, gfFloorY + 0.22, -0.45);
    addBox(gfInterior, 2.35, 0.42, 0.2, matSofa, 1.1, gfFloorY + 0.56, -0.78);
    addBox(gfInterior, 0.82, 0.36, 1.55, matSofa, 1.88, gfFloorY + 0.22, -0.05);
    addBox(gfInterior, 1.15, 0.18, 0.72, matConcrete, 0.65, gfFloorY + 0.14, 0.48);
    addBox(gfInterior, 0.22, 0.12, 0.22, matDarkBronze, 0.65, gfFloorY + 0.28, 0.48, false);
    addBox(gfInterior, 0.72, 0.38, 0.72, matSofa, -0.6, gfFloorY + 0.21, 0.25);
    addBox(gfInterior, 0.16, 2.5, 1.8, matLouver, -1.45, 1.65, -0.65);

    // Ground floor overhanging timber soffit & concrete roof slab
    addBox(villaRoot, 8.85, 0.12, 4.28, matTimber, 0.02, gfCeilingY - 0.02, -0.02);
    addBox(villaRoot, 8.95, 0.22, 4.38, matConcrete, 0.02, gfCeilingY + 0.14, -0.02);

    // Ground floor front, right & rear glass glazing + sleek black mullions
    const glassHeight = 2.52;
    const glassCenterY = gfFloorY + glassHeight / 2;
    const addGlazingWall = (x, y, z, width, rotY = 0, panels = 5) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;
      addBox(grp, width, glassHeight, 0.03, matGlass, 0, 0, 0, false);
      addBox(grp, width + 0.04, 0.05, 0.06, matDarkBronze, 0, glassHeight / 2, 0);
      addBox(grp, width + 0.04, 0.05, 0.06, matDarkBronze, 0, -glassHeight / 2, 0);
      for (let i = 0; i <= panels; i++) {
        const mx = -width / 2 + (width * i) / panels;
        addBox(grp, 0.045, glassHeight, 0.06, matDarkBronze, mx, 0, 0);
      }
      villaRoot.add(grp);
    };
    addGlazingWall(0.65, glassCenterY, 1.72, 4.75, 0, 5);
    addGlazingWall(0.65, glassCenterY, -1.78, 4.65, 0, 5);
    addGlazingWall(3.03, glassCenterY, 0.02, 3.45, Math.PI / 2, 3);

    // Vertical dark architectural louvers flanking front & back corners + left wall
    const addLouverBay = (startX, endX, z, yBot, yTop, count, depth = 0.26, rotY = 0) => {
      const grp = new THREE.Group();
      const h = yTop - yBot;
      const y = yBot + h / 2;
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const lx = startX + (endX - startX) * t;
        addBox(grp, 0.045, h, depth, matLouver, rotY ? 0 : lx, y, rotY ? lx : z);
      }
      if (rotY) grp.position.x = z;
      villaRoot.add(grp);
    };
    addLouverBay(-4.05, -2.75, 1.55, gfFloorY, gfCeilingY, 11, 0.24);
    addLouverBay(-2.25, -1.78, 1.72, gfFloorY, gfCeilingY, 5, 0.22);
    addLouverBay(3.18, 4.02, 1.55, gfFloorY, gfCeilingY, 7, 0.24);
    addLouverBay(-3.95, -2.65, -1.62, gfFloorY, gfCeilingY, 10, 0.24);
    addLouverBay(3.15, 4.02, -1.62, gfFloorY, gfCeilingY, 7, 0.24);

    // ─── 4. SECOND STORY 360° CANTILEVERED CONCRETE FRAME & LOUNGE ───
    const ufFloorY = 3.26;
    const ufCeilingY = 5.66;

    // Left upper suite with concrete frame, front + back glazing & left elevation louver slot
    addBox(villaRoot, 2.95, 0.18, 3.75, matConcrete, -2.85, ufFloorY + 0.04, -0.15);
    addBox(villaRoot, 0.26, 2.55, 1.45, matConcrete, -4.22, 4.5, 0.92);
    addBox(villaRoot, 0.26, 2.55, 1.25, matConcrete, -4.22, 4.5, -1.35);
    addBox(villaRoot, 0.26, 0.42, 1.05, matConcrete, -4.22, 5.56, -0.22);
    addGlazingWall(-4.14, 4.46, -0.22, 0.95, Math.PI / 2, 1);
    for (let s = 0; s < 4; s++) {
      addBox(villaRoot, 0.14, 2.15, 0.045, matLouver, -4.26, 4.42, -0.58 + s * 0.24);
    }
    addBox(villaRoot, 3.05, 0.22, 3.8, matConcrete, -2.82, 5.68, -0.15);
    addGlazingWall(-3.1, 4.44, 1.38, 1.75, 0, 2);
    addGlazingWall(-2.85, 4.44, -1.68, 2.25, 0, 3);
    addLouverBay(-2.05, -1.25, 1.48, ufFloorY + 0.1, ufCeilingY - 0.1, 7, 0.22);
    addLouverBay(-3.95, -2.6, -1.78, ufFloorY + 0.1, ufCeilingY - 0.1, 8, 0.22);

    // RIGHT PROTRUDING CANTILEVERED CONCRETE PORTAL (with matching rear terrace opening!)
    addBox(villaRoot, 5.45, 0.26, 4.75, matConcrete, 1.6, 5.82, 0.18);
    addBox(villaRoot, 4.92, 0.09, 4.52, matTimber, 1.6, 5.65, 0.18);
    addBox(villaRoot, 5.45, 0.24, 4.68, matConcrete, 1.6, ufFloorY + 0.06, 0.18);
    addBox(villaRoot, 0.28, 2.74, 4.68, matConcrete, -0.98, 4.54, 0.18);
    addBox(villaRoot, 0.28, 2.74, 2.05, matConcrete, 4.18, 4.54, 1.45);
    addBox(villaRoot, 0.28, 2.74, 1.55, matConcrete, 4.18, 4.54, -1.35);
    addBox(villaRoot, 0.28, 0.45, 1.15, matConcrete, 4.18, 5.64, 0.05);
    addGlazingWall(4.12, 4.46, 0.02, 1.0, Math.PI / 2, 1);
    for (let s = 0; s < 4; s++) {
      addBox(villaRoot, 0.16, 2.35, 0.045, matLouver, 4.22, 4.46, -0.34 + s * 0.24);
    }

    // Upstairs interior partition & double-sided warm cove accents
    addBox(villaRoot, 0.9, 2.42, 0.24, matInteriorWall, -0.2, 4.52, -0.55);
    addBox(villaRoot, 0.06, 2.2, 0.06, matWarmGlow, 0.26, 4.45, -0.55, false);
    addBox(villaRoot, 0.06, 2.2, 0.06, matWarmGlow, 3.65, 4.45, -1.55, false);

    // Upstairs lounge sofa & terrace coffee bar
    addBox(villaRoot, 2.2, 0.36, 0.85, matSofa, 1.35, ufFloorY + 0.32, 0.15);
    addBox(villaRoot, 0.9, 0.18, 0.55, matConcrete, 1.35, ufFloorY + 0.24, 1.05);

    // Upper floor front & rear full-height glazing
    addGlazingWall(1.42, 4.51, 0.72, 4.35, 0, 4);
    addGlazingWall(1.52, 4.51, -1.18, 4.15, 0, 4);
    addLouverBay(-0.78, 0.12, 1.12, ufFloorY + 0.18, ufCeilingY, 7, 0.22);

    // Upper FRONT & REAR CLEAR GLASS BALUSTRADES
    addBox(villaRoot, 4.92, 0.84, 0.035, matGlass, 1.6, ufFloorY + 0.60, 2.36, false);
    addBox(villaRoot, 4.94, 0.055, 0.075, matDarkBronze, 1.6, ufFloorY + 0.20, 2.36);
    addBox(villaRoot, 4.94, 0.04, 0.055, matDarkBronze, 1.6, ufFloorY + 1.03, 2.36);

    addBox(villaRoot, 4.92, 0.84, 0.035, matGlass, 1.6, ufFloorY + 0.60, -2.02, false);
    addBox(villaRoot, 4.94, 0.055, 0.075, matDarkBronze, 1.6, ufFloorY + 0.20, -2.02);
    addBox(villaRoot, 4.94, 0.04, 0.055, matDarkBronze, 1.6, ufFloorY + 1.03, -2.02);

    // Recessed warm soffit downlight pucks (Front + Rear cantilevers)
    const puckGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12));
    [
      [-0.4, gfCeilingY - 0.07, 1.85],
      [1.1, gfCeilingY - 0.07, 1.85],
      [2.5, gfCeilingY - 0.07, 1.85],
      [-0.4, gfCeilingY - 0.07, -1.88],
      [1.1, gfCeilingY - 0.07, -1.88],
      [2.5, gfCeilingY - 0.07, -1.88],
      [-0.1, 5.61, 2.15],
      [1.25, 5.61, 2.15],
      [2.6, 5.61, 2.15],
      [3.55, 5.61, 2.15],
      [0.2, 5.61, -1.85],
      [1.6, 5.61, -1.85],
      [3.1, 5.61, -1.85],
    ].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(puckGeo, matWarmGlow);
      p.position.set(px, py, pz);
      villaRoot.add(p);
    });

    // ─── 5. FLUSH CORNER FIN SPINE & GOLD ORBITAL HALO ARC ───
    const finGroup = new THREE.Group();
    finGroup.position.set(3.25, 5.15, -2.28);
    for (let f = 0; f < 6; f++) {
      addBox(finGroup, 0.11, 5.6, 0.42, matDarkBronze, -0.65 + f * 0.26, 1.2, 0, false);
    }
    villaRoot.add(finGroup);

    // Slender metallic golden halo arc curving gracefully over upper roofline
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 5.85, -1.6),
      new THREE.Vector3(-0.35, 6.72, -1.1),
      new THREE.Vector3(1.25, 7.12, -0.5),
      new THREE.Vector3(2.85, 6.95, 0.25),
    ]);
    const arcMesh = new THREE.Mesh(track(new THREE.TubeGeometry(arcCurve, 44, 0.018, 8, false)), matGoldArc);
    villaRoot.add(arcMesh);

    // ─── 6. BOTANICAL TREES, ROOF FOLIAGE & UPLIGHT SHRUBS ───
    const buildTree = (x, y, z, scale = 1) => {
      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.11, 1.9, 8)), matBark);
      trunk.position.y = 0.95;
      trunk.castShadow = true;
      tree.add(trunk);

      const b1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.06, 1.15, 7)), matBark);
      b1.position.set(-0.24, 1.8, 0.1);
      b1.rotation.z = 0.42;
      tree.add(b1);

      const b2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.06, 1.25, 7)), matBark);
      b2.position.set(0.26, 1.85, -0.08);
      b2.rotation.z = -0.38;
      tree.add(b2);

      const clusters = [
        [0, 2.55, 0, 0.68, matFoliageDeep],
        [-0.48, 2.28, 0.22, 0.56, matFoliageLight],
        [0.48, 2.34, -0.18, 0.58, matFoliageLight],
        [-0.22, 2.72, -0.26, 0.52, matFoliageDeep],
        [0.24, 2.75, 0.25, 0.50, matFoliageLight],
        [0.0, 2.15, 0.36, 0.48, matFoliageDeep],
      ];
      clusters.forEach(([cx, cy, cz, r, mat]) => {
        const foliage = new THREE.Mesh(track(new THREE.IcosahedronGeometry(r, 1)), mat);
        foliage.position.set(cx, cy, cz);
        foliage.castShadow = true;
        tree.add(foliage);
      });

      villaRoot.add(tree);
    };

    // Flanking left and right courtyard feature trees
    buildTree(-4.65, 0.28, 1.65, 1.05);
    buildTree(4.65, 0.28, 1.65, 0.96);

    // Rooftop left parapet lush trees peeking cleanly behind left wing
    buildTree(-2.15, 5.65, -0.65, 0.85);
    buildTree(-1.45, 5.65, -1.1, 0.72);

    // Indoor/balcony potted palms
    const addPlanter = (x, y, z, s = 1) => {
      const p = new THREE.Group();
      p.position.set(x, y, z);
      p.scale.setScalar(s);
      const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 12)), matDarkBronze);
      pot.position.y = 0.19;
      p.add(pot);
      const leaf = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.32, 1)), matFoliageLight);
      leaf.position.y = 0.55;
      leaf.scale.y = 1.35;
      p.add(leaf);
      villaRoot.add(p);
    };
    addPlanter(-0.4, gfFloorY, 1.25, 1.05);
    addPlanter(2.45, gfFloorY, 1.2, 1.05);
    addPlanter(3.48, ufFloorY + 0.18, 1.82, 1.12);
    addPlanter(3.45, ufFloorY + 0.18, -1.58, 1.08);
    addPlanter(-0.35, ufFloorY + 0.18, -1.58, 1.0);

    // 360-degree oval garden perimeter shrubs & warm amber uplight dots
    const shrubAngles = [
      // Front left & right beds
      2.35, 2.52, 2.7, 2.88, 3.04, 3.22,
      -0.08, 0.1, 0.28, 0.46, 0.64, 0.82,
      // Rear left & right beds (excluding back steps around -PI/2)
      3.48, 3.68, 3.9, 4.12, 4.3,
      5.15, 5.36, 5.58, 5.8, 6.02,
    ];
    shrubAngles.forEach((ang, idx) => {
      const sx = Math.cos(ang) * 5.15;
      const sz = 0.15 + Math.sin(ang) * 2.72;
      const r = 0.28 + (idx % 3) * 0.08;
      const shrub = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(r, 1)),
        idx % 2 === 0 ? matFoliageDeep : matFoliageLight
      );
      shrub.position.set(sx, 0.35 + r * 0.45, sz);
      shrub.scale.set(1.25, 0.82, 1.15);
      villaRoot.add(shrub);

      if (idx % 2 === 1) {
        const upDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 8, 8)), matWarmGlow);
        upDot.position.set(sx * 0.98, 0.30, sz * 1.05);
        villaRoot.add(upDot);
      }
    });

    // ─── 7. 360° ARCHITECTURAL & GOLDEN CINEMATIC LIGHTING ───
    const hemi = new THREE.HemisphereLight(0xc2cfde, 0x261d14, 0.72);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight(0xffdca8, 2.15);
    keySun.position.set(7.5, 9.5, 9.0);
    keySun.castShadow = true;
    keySun.shadow.mapSize.set(1024, 1024);
    keySun.shadow.camera.near = 2;
    keySun.shadow.camera.far = 32;
    keySun.shadow.camera.left = -8;
    keySun.shadow.camera.right = 8;
    keySun.shadow.camera.top = 8;
    keySun.shadow.camera.bottom = -4;
    keySun.shadow.bias = -0.0005;
    scene.add(keySun);

    // Warm golden backlight so the rear & side elevations glow richly during 360° orbit
    const rearSun = new THREE.DirectionalLight(0xffd296, 1.55);
    rearSun.position.set(-7.5, 8.5, -10.5);
    scene.add(rearSun);

    const rimFill = new THREE.DirectionalLight(0x88a4c8, 0.75);
    rimFill.position.set(-9, 6, 4);
    scene.add(rimFill);

    // Warm interior room glow PointLights (living pavilion + upper suite + subtle porch uplight)
    const gfWarmLight = new THREE.PointLight(0xffbf70, 9.0, 12, 1.5);
    gfWarmLight.position.set(0.95, 2.45, -0.05);
    villaRoot.add(gfWarmLight);

    const ufWarmLight = new THREE.PointLight(0xffc97f, 7.8, 11, 1.5);
    ufWarmLight.position.set(1.55, 5.05, 0.05);
    villaRoot.add(ufWarmLight);

    const leftRoomLight = new THREE.PointLight(0xffb45c, 4.8, 7, 1.6);
    leftRoomLight.position.set(-2.9, 4.6, -0.1);
    villaRoot.add(leftRoomLight);

    // ─── 8. FULL 360° SEAMLESS CLOCKWISE ORBIT (FRONT -> BACK -> FRONT) ───
    const camPosCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.1, 2.35, 13.8),  // 0.00: Front Hero View
        new THREE.Vector3(0.4, 2.08, 10.6),   // 0.14: Dolly forward onto front facade
        new THREE.Vector3(8.4, 2.45, 9.5),    // 0.28: Clockwise turn right-front
        new THREE.Vector3(12.9, 2.95, 0.2),   // 0.42: Full right elevation view
        new THREE.Vector3(7.9, 3.45, -10.8),  // 0.56: Clockwise sweep to rear quarter
        new THREE.Vector3(-0.6, 3.35, -13.4), // 0.68: Full Back / Rear Elevation view
        new THREE.Vector3(-10.8, 3.05, -6.2), // 0.80: Clockwise left-rear sweep
        new THREE.Vector3(-12.2, 2.75, 2.6),  // 0.88: Full left side elevation
        new THREE.Vector3(-7.6, 2.45, 10.9),  // 0.94: Returning cleanly toward front left
      ],
      true,
      'catmullrom',
      0.46
    );

    const camTargetCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.25, 2.52, 0.0),
        new THREE.Vector3(0.45, 2.58, 0.15),
        new THREE.Vector3(0.35, 2.52, 0.0),
        new THREE.Vector3(0.2, 2.48, 0.0),
        new THREE.Vector3(0.15, 2.45, -0.05),
        new THREE.Vector3(0.15, 2.45, -0.05),
        new THREE.Vector3(0.15, 2.48, 0.0),
        new THREE.Vector3(0.15, 2.5, 0.0),
        new THREE.Vector3(0.2, 2.52, 0.0),
      ],
      true,
      'catmullrom',
      0.46
    );

    const posScratch = new THREE.Vector3();
    const targetScratch = new THREE.Vector3();
    let fitScale = 1.0;

    const updateSize = () => {
      const w = Math.max(240, container.clientWidth || window.innerWidth || 560);
      const h = Math.max(220, container.clientHeight || 420);
      const isNarrow = w < 720;
      const dpr = Math.min(window.devicePixelRatio || 1, isNarrow ? 1.5 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 0.95 ? 45 : aspect < 1.25 ? 40 : 35;
      const vHalfRad = THREE.MathUtils.degToRad(camera.fov / 2);
      const minHalfSpan = Math.min(Math.tan(vHalfRad), aspect * Math.tan(vHalfRad));
      fitScale = THREE.MathUtils.clamp(0.32 / Math.max(0.18, minHalfSpan), 0.94, 1.48);
      camera.updateProjectionMatrix();
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => updateSize()) : null;
    resizeObs?.observe(container);

    let animId = null;
    let isInView = true;
    const startTime = performance.now();

    const applyFrameAt = (u) => {
      camPosCurve.getPointAt(u, posScratch);
      camTargetCurve.getPointAt(u, targetScratch);

      if (Math.abs(fitScale - 1.0) > 0.005) {
        posScratch.sub(targetScratch).multiplyScalar(fitScale).add(targetScratch);
      }

      camera.position.copy(posScratch);
      camera.lookAt(targetScratch);

      // Smooth golden directional sun glide orbiting harmoniously with the camera
      const sunAngle = u * Math.PI * 2;
      keySun.position.x = 9.5 * Math.cos(sunAngle + 0.55);
      keySun.position.z = 9.5 * Math.sin(sunAngle + 0.55);
      keySun.intensity = 2.05 + 0.25 * Math.sin(sunAngle);

      renderer.render(scene, camera);
    };

    const tick = (now) => {
      if (!isInView) {
        animId = null;
        return;
      }
      const elapsedSec = (now - startTime) / 1000;
      const u = prefersReducedMotion ? 0 : (elapsedSec % LOOP_DURATION_SEC) / LOOP_DURATION_SEC;
      applyFrameAt(u);
      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(tick);
      } else {
        animId = null;
      }
    };

    const startLoop = () => {
      if (prefersReducedMotion) {
        applyFrameAt(0);
        return;
      }
      if (!animId) {
        animId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    let observer = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          isInView = Boolean(entry?.isIntersecting);
          if (isInView) startLoop();
          else stopLoop();
        },
        { rootMargin: '200px 0px' }
      );
      observer.observe(container);
    } else {
      startLoop();
    }

    // Immediate first frame draw so no blank flicker occurs on mount
    applyFrameAt(0);

    return () => {
      stopLoop();
      observer?.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener('resize', updateSize);
      envTarget.dispose();
      disposables.forEach((d) => {
        if (d && typeof d.dispose === 'function') d.dispose();
      });
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className={`villa-3d-fallback ${className}`}>
        <img
          src="/why-us/villa-fallback.jpg"
          alt="EFIVE Studio Luxury Modern Villa Architecture"
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`villa-3d-stage ${className}`}
      aria-label="Interactive 3D architectural visualization of modern concrete and glass villa"
    />
  );
}
