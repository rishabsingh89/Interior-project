import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Generates an organic ivory/warm-beige architectural limestone texture
 * with subtle staggered ashlar panel lines. Used with material color 0xffffff
 * so WebGL texture multiplication keeps the facade luminous.
 */
function createLimestoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3ede3';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 4129;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1800; i += 1) {
    const x = nextRand() * 256;
    const y = nextRand() * 256;
    const w = 1 + nextRand() * 2.5;
    const h = 1 + nextRand() * 1.5;
    const shade = nextRand() > 0.5 ? 'rgba(255,252,246,0.16)' : 'rgba(182,167,145,0.10)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);
  }

  // Subtle horizontal & staggered vertical architectural limestone seams
  ctx.strokeStyle = 'rgba(150, 134, 112, 0.14)';
  ctx.lineWidth = 1;
  const rowHeight = 32;
  for (let y = rowHeight; y < 256; y += rowHeight) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();

    const offset = ((y / rowHeight) % 2) * 64;
    for (let x = offset; x < 256; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, y - rowHeight);
      ctx.lineTo(x + 0.5, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Generates warm veined travertine stone texture for terrace slabs,
 * entrance stairs, stone piers, and foundation plinths.
 */
function createTravertineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e4dac9';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 8317;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < 256; y += 2) {
    const alpha = 0.04 + nextRand() * 0.07;
    ctx.fillStyle = nextRand() > 0.45 ? `rgba(255, 250, 240, ${alpha})` : `rgba(156, 140, 118, ${alpha})`;
    ctx.fillRect(0, y, 256, 1 + nextRand() * 2);
  }

  ctx.strokeStyle = 'rgba(130, 115, 95, 0.16)';
  ctx.lineWidth = 1.1;
  for (let pos = 64; pos < 256; pos += 64) {
    ctx.beginPath();
    ctx.moveTo(0, pos + 0.5);
    ctx.lineTo(256, pos + 0.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pos + 0.5, 0);
    ctx.lineTo(pos + 0.5, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * Generates slatted European oak wood cladding texture for soffits,
 * entrance doors, and vertical architectural facade accents.
 */
function createTimberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#a87d52';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 1993;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const plankWidth = 32;
  for (let x = 0; x < 512; x += plankWidth) {
    const tone = (nextRand() - 0.5) * 18;
    const r = Math.min(255, Math.max(0, 168 + tone));
    const g = Math.min(255, Math.max(0, 125 + tone * 0.8));
    const b = Math.min(255, Math.max(0, 82 + tone * 0.55));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(x, 0, plankWidth - 2, 512);

    ctx.fillStyle = 'rgba(72, 46, 24, 0.14)';
    for (let f = 0; f < 10; f += 1) {
      const gx = x + nextRand() * (plankWidth - 4);
      ctx.fillRect(gx, 0, 1, 512);
    }

    ctx.fillStyle = 'rgba(42, 28, 16, 0.52)';
    ctx.fillRect(x + plankWidth - 2, 0, 2, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * Generates a warm-taupe architectural standing-seam metal/slate roof texture
 * complementing the ivory, beige, and gold villa palette.
 */
function createRoofTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7e7569';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 6401;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 3000; i += 1) {
    const x = nextRand() * 512;
    const y = nextRand() * 512;
    ctx.fillStyle = nextRand() > 0.5 ? 'rgba(255,248,236,0.06)' : 'rgba(38,34,28,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(255, 246, 230, 0.14)';
    ctx.fillRect(x, 0, 2, 512);
    ctx.fillStyle = 'rgba(34, 30, 26, 0.35)';
    ctx.fillRect(x + 2, 0, 2, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Generates warm architectural interior backdrop illumination visible behind
 * floor-to-ceiling windows to create multi-layered interior depth.
 */
function createInteriorGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fae0b8');
  grad.addColorStop(0.32, '#e2be8f');
  grad.addColorStop(0.74, '#9b7b58');
  grad.addColorStop(1, '#5d4732');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 16; x < 240; x += 28) {
    const fold = ctx.createLinearGradient(x, 0, x + 20, 0);
    fold.addColorStop(0, 'rgba(65,45,28,0.18)');
    fold.addColorStop(0.5, 'rgba(255,244,224,0.12)');
    fold.addColorStop(1, 'rgba(65,45,28,0.18)');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 18, 22, 228);
  }

  const halo = ctx.createRadialGradient(128, 62, 6, 128, 62, 86);
  halo.addColorStop(0, 'rgba(255, 248, 232, 0.72)');
  halo.addColorStop(1, 'rgba(255, 248, 232, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft elliptical studio ground shadow texture fading smoothly
 * into the dark charcoal blueprint backdrop.
 */
function createGroundShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 250);
  grad.addColorStop(0, 'rgba(2, 2, 3, 0.85)');
  grad.addColorStop(0.52, 'rgba(4, 4, 6, 0.52)');
  grad.addColorStop(0.82, 'rgba(5, 5, 7, 0.16)');
  grad.addColorStop(1, 'rgba(5, 5, 7, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a complete, multi-elevation Modern European Luxury Villa 3D model
 * inside a unified pivot group. Every part uses shared tracked disposables.
 */
function buildLuxuryVilla(disposables) {
  const trackGeom = (g) => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = (t) => {
    disposables.textures.push(t);
    return t;
  };

  const limestoneTex = trackTex(createLimestoneTexture());
  const travertineTex = trackTex(createTravertineTexture());
  const timberTex = trackTex(createTimberTexture());
  const roofTex = trackTex(createRoofTexture());
  const interiorTex = trackTex(createInteriorGlowTexture());
  const shadowTex = trackTex(createGroundShadowTexture());

  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: limestoneTex,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const warmPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f2e8,
      roughness: 0.76,
      metalness: 0.02,
    })
  );

  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: travertineTex,
      roughness: 0.80,
      metalness: 0.03,
    })
  );

  const stoneAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xddd2c0,
      map: travertineTex,
      roughness: 0.82,
      metalness: 0.04,
    })
  );

  const timberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: timberTex,
      roughness: 0.64,
      metalness: 0.04,
    })
  );

  const darkBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c2722,
      roughness: 0.36,
      metalness: 0.62,
    })
  );

  const champagneBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcab082,
      roughness: 0.28,
      metalness: 0.72,
    })
  );

  const roofMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofTex,
      roughness: 0.56,
      metalness: 0.22,
    })
  );

  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcad9df,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.14,
      reflectivity: 0.88,
      clearcoat: 0.92,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    })
  );

  const balustradeGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd6e5ea,
      transparent: true,
      opacity: 0.34,
      roughness: 0.06,
      metalness: 0.10,
      reflectivity: 0.9,
      clearcoat: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const interiorGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: interiorTex,
      emissive: 0xffe0ae,
      emissiveMap: interiorTex,
      emissiveIntensity: 0.68,
      roughness: 0.85,
    })
  );

  const stepLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe6bd,
      emissive: 0xffd28d,
      emissiveIntensity: 0.95,
      roughness: 0.3,
    })
  );

  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3127,
      roughness: 0.94,
    })
  );

  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c4735,
      roughness: 0.88,
    })
  );

  const foliageLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x627757,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const foliageMidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4f6446,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const foliageDeepMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3e5137,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const villa = new THREE.Group();

  const addBox = (parent, w, h, d, x, y, z, mat, castShadow = true, receiveShadow = true) => {
    const mesh = new THREE.Mesh(trackGeom(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  /**
   * Builds a sculpted architectural window bay proud of the exterior wall surface:
   * - Warm backlit interior backing just proud (+0.01) of masonry so it is never wall-occluded
   * - Deep dark-bronze architectural frame reveal protruding outward (+0..+0.11)
   * - Outer champagne limestone/stone window surround casing & protruding window sill
   * - Crisp mullions, upper transom, and glossy reflective glass pane
   */
  const addWindowBay = ({
    parent,
    orientation = 'front',
    x,
    y,
    z,
    width,
    height,
    bays = 2,
    depth = 0.11,
  }) => {
    const bayGroup = new THREE.Group();
    bayGroup.position.set(x, y, z);
    if (orientation === 'left') bayGroup.rotation.y = -Math.PI / 2;
    else if (orientation === 'right') bayGroup.rotation.y = Math.PI / 2;
    else if (orientation === 'back') bayGroup.rotation.y = Math.PI;

    const frameThick = 0.044;
    const mullionThick = 0.032;

    // Warm lit interior backing proud of exterior masonry wall (zero z-fighting)
    addBox(
      bayGroup,
      width - frameThick * 1.4,
      height - frameThick * 1.4,
      0.016,
      0,
      0,
      0.012,
      interiorGlowMat,
      false,
      false
    );

    // Architectural bronze casing perimeter protruding cleanly outward from wall (+0 to +depth)
    addBox(bayGroup, width, frameThick, depth, 0, height / 2 - frameThick / 2, depth / 2, darkBronzeMat, true, true);
    addBox(bayGroup, width, frameThick, depth + 0.025, 0, -height / 2 + frameThick / 2, (depth + 0.025) / 2, darkBronzeMat, true, true);
    addBox(bayGroup, frameThick, height, depth, -width / 2 + frameThick / 2, 0, depth / 2, darkBronzeMat, true, true);
    addBox(bayGroup, frameThick, height, depth, width / 2 - frameThick / 2, 0, depth / 2, darkBronzeMat, true, true);

    // Subtle limestone outer casing head & jamb reveal trim around large bays
    addBox(bayGroup, width + 0.08, 0.038, depth * 0.72, 0, height / 2 + 0.018, depth * 0.36, stoneAccentMat, true, true);
    addBox(bayGroup, width + 0.09, 0.034, depth * 0.88, 0, -height / 2 - 0.016, depth * 0.44, travertineMat, true, true);

    // Vertical division mullions
    for (let i = 1; i < bays; i += 1) {
      const mx = -width / 2 + (width / bays) * i;
      addBox(bayGroup, mullionThick, height - frameThick * 1.8, depth * 0.76, mx, 0, depth * 0.40, darkBronzeMat, true, true);
    }

    // Horizontal architectural upper transom bar
    addBox(bayGroup, width - frameThick * 1.8, mullionThick * 0.75, depth * 0.68, 0, height * 0.22, depth * 0.38, darkBronzeMat, true, true);

    // Glossy low-iron reflective glass pane sitting inside outer bronze reveal
    const glassMesh = new THREE.Mesh(
      trackGeom(new THREE.BoxGeometry(width - frameThick * 1.4, height - frameThick * 1.4, 0.016)),
      windowGlassMat
    );
    glassMesh.position.set(0, 0, depth * 0.56);
    glassMesh.castShadow = false;
    glassMesh.receiveShadow = false;
    bayGroup.add(glassMesh);

    parent.add(bayGroup);
  };

  /**
   * Builds a glass balcony balustrade with dark bronze base shoe, posts,
   * champagne-bronze top handrail, and transparent laminated glass panel.
   */
  const addGlassRailing = (parent, x1, z1, x2, z2, baseY, railHeight = 0.44) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;

    const angle = Math.atan2(dx, dz);
    const railGroup = new THREE.Group();
    railGroup.position.set((x1 + x2) / 2, baseY, (z1 + z2) / 2);
    railGroup.rotation.y = angle - Math.PI / 2;

    addBox(railGroup, len, 0.045, 0.042, 0, 0.022, 0, darkBronzeMat, true, true);

    const glass = new THREE.Mesh(
      trackGeom(new THREE.BoxGeometry(len - 0.04, railHeight - 0.06, 0.016)),
      balustradeGlassMat
    );
    glass.position.set(0, railHeight / 2, 0);
    railGroup.add(glass);

    addBox(railGroup, len + 0.02, 0.026, 0.038, 0, railHeight, 0, champagneBrassMat, true, true);

    const postCount = Math.max(2, Math.round(len / 1.15) + 1);
    for (let i = 0; i < postCount; i += 1) {
      const px = -len / 2 + (len / (postCount - 1)) * i;
      addBox(railGroup, 0.024, railHeight, 0.032, px, railHeight / 2, 0, darkBronzeMat, true, true);
    }

    parent.add(railGroup);
  };

  /**
   * Builds stylized ornamental architectural courtyard trees & cypresses.
   */
  const addOrnamentalTree = (parent, x, baseY, z, scale = 1.0, style = 'olive') => {
    const tree = new THREE.Group();
    tree.position.set(x, baseY, z);

    if (style === 'cypress') {
      const trunk = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.035 * scale, 0.055 * scale, 0.52 * scale, 8)), trunkMat);
      trunk.position.y = 0.26 * scale;
      trunk.castShadow = true;
      tree.add(trunk);

      const layers = [
        { r: 0.25, h: 0.65, y: 0.65, mat: foliageDeepMat },
        { r: 0.21, h: 0.68, y: 1.02, mat: foliageMidMat },
        { r: 0.14, h: 0.62, y: 1.38, mat: foliageLightMat },
      ];
      layers.forEach((l) => {
        const cone = new THREE.Mesh(trackGeom(new THREE.ConeGeometry(l.r * scale, l.h * scale, 10)), l.mat);
        cone.position.y = l.y * scale;
        cone.castShadow = true;
        cone.receiveShadow = true;
        tree.add(cone);
      });
    } else {
      const trunk = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.04 * scale, 0.068 * scale, 0.68 * scale, 8)), trunkMat);
      trunk.position.y = 0.34 * scale;
      trunk.castShadow = true;
      tree.add(trunk);

      const branch1 = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.022 * scale, 0.034 * scale, 0.34 * scale, 7)), trunkMat);
      branch1.position.set(-0.08 * scale, 0.62 * scale, 0.04 * scale);
      branch1.rotation.z = 0.42;
      branch1.castShadow = true;
      tree.add(branch1);

      const branch2 = new THREE.Mesh(trackGeom(new THREE.CylinderGeometry(0.022 * scale, 0.034 * scale, 0.34 * scale, 7)), trunkMat);
      branch2.position.set(0.09 * scale, 0.64 * scale, -0.04 * scale);
      branch2.rotation.z = -0.38;
      branch2.castShadow = true;
      tree.add(branch2);

      const clusters = [
        { x: 0, y: 0.94, z: 0, r: 0.31, mat: foliageMidMat },
        { x: -0.22, y: 0.84, z: 0.12, r: 0.24, mat: foliageLightMat },
        { x: 0.23, y: 0.86, z: -0.08, r: 0.25, mat: foliageDeepMat },
        { x: 0.04, y: 0.82, z: 0.21, r: 0.22, mat: foliageLightMat },
        { x: -0.06, y: 1.08, z: -0.05, r: 0.21, mat: foliageLightMat },
      ];
      clusters.forEach((c) => {
        const sphere = new THREE.Mesh(trackGeom(new THREE.DodecahedronGeometry(c.r * scale, 1)), c.mat);
        sphere.position.set(c.x * scale, c.y * scale, c.z * scale);
        sphere.scale.set(1.08, 0.78, 1.04);
        sphere.castShadow = true;
        sphere.receiveShadow = true;
        tree.add(sphere);
      });
    }

    parent.add(tree);
  };

  const addShrub = (parent, x, baseY, z, r = 0.18, mat = foliageMidMat) => {
    const shrub = new THREE.Mesh(trackGeom(new THREE.DodecahedronGeometry(r, 1)), mat);
    shrub.position.set(x, baseY + r * 0.68, z);
    shrub.scale.set(1.15, 0.82, 1.05);
    shrub.castShadow = true;
    shrub.receiveShadow = true;
    parent.add(shrub);
  };

  // =========================================================================
  // 1. SOFT STUDIO CONTACT SHADOW & STEPPED ARCHITECTURAL PLINTH
  // =========================================================================
  const shadowPlane = new THREE.Mesh(
    trackGeom(new THREE.PlaneGeometry(11.6, 8.6)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    )
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -1.615, 0.15);
  villa.add(shadowPlane);

  // Lower stepped limestone foundation base (y: -1.60 to -1.48)
  addBox(villa, 7.36, 0.12, 4.70, 0, -1.54, 0.08, stoneAccentMat, true, true);
  // Main raised front terrace & podium deck (y: -1.48 to -1.26, top at -1.26)
  addBox(villa, 6.96, 0.22, 4.32, 0, -1.37, 0.10, travertineMat, true, true);
  // Clean champagne-limestone coping curb around front terrace lip
  addBox(villa, 7.04, 0.045, 4.40, 0, -1.285, 0.10, limestoneMat, true, true);

  // Grand 4-tier Front Entrance Steps (-1.60 -> -1.26)
  const stepSpecs = [
    { w: 2.48, d: 0.42, y: -1.557, z: 2.54 },
    { w: 2.34, d: 0.40, y: -1.472, z: 2.34 },
    { w: 2.20, d: 0.40, y: -1.387, z: 2.14 },
    { w: 2.08, d: 0.42, y: -1.302, z: 1.94 },
  ];
  stepSpecs.forEach((step) => {
    addBox(villa, step.w, 0.085, step.d, -0.18, step.y, step.z, travertineMat, true, true);
    addBox(villa, step.w - 0.12, 0.015, 0.025, -0.18, step.y - 0.032, step.z + step.d / 2 - 0.01, stepLedMat, false, false);
  });

  // Flanking architectural stone cheek-walls beside steps
  addBox(villa, 0.14, 0.30, 0.98, -1.42, -1.43, 2.22, stoneAccentMat, true, true);
  addBox(villa, 0.14, 0.30, 0.98, 1.06, -1.43, 2.22, stoneAccentMat, true, true);

  // =========================================================================
  // 2. GROUND FLOOR VOLUMES, PORTICO & FLOOR-TO-CEILING WINDOWS (-1.26 -> +0.16)
  // =========================================================================
  const gfFloorY = -1.26;
  const gfHeight = 1.42;
  const gfCenterY = gfFloorY + gfHeight / 2; // -0.55

  // Main Ground Core Massing (x: -2.40..+1.70, z: -1.55..+1.11)
  addBox(villa, 4.10, gfHeight, 2.66, -0.35, gfCenterY, -0.22, limestoneMat, true, true);

  // Left Wing Ground Volume (x: -3.26..-1.38, z: -1.23..+1.35)
  addBox(villa, 1.88, gfHeight, 2.58, -2.32, gfCenterY, 0.06, warmPlasterMat, true, true);
  // Crisp Left Corner Limestone Pier
  addBox(villa, 0.34, gfHeight + 0.04, 0.34, -3.14, gfCenterY, 1.24, stoneAccentMat, true, true);
  // Left facade rear corner pilaster
  addBox(villa, 0.20, gfHeight + 0.04, 0.28, -3.20, gfCenterY, -0.96, stoneAccentMat, true, true);

  // Right Wing Ground Volume (x: +0.93..+3.11, z: -1.46..+0.78)
  addBox(villa, 2.18, gfHeight, 2.24, 2.02, gfCenterY, -0.34, limestoneMat, true, true);
  // Right outer feature travertine pier & loggia colonnade column
  addBox(villa, 0.30, gfHeight + 0.02, 0.38, 3.00, gfCenterY, 0.94, stoneAccentMat, true, true);
  addBox(villa, 0.22, gfHeight + 0.02, 0.22, 1.98, gfCenterY, 0.94, stoneAccentMat, true, true);

  // Signature Architectural Vertical Stone Chimney / Spine Pier (unifies both storeys & roofs)
  addBox(villa, 0.62, 4.02, 0.94, 0.62, 0.75, -0.45, stoneAccentMat, true, true);
  addBox(villa, 0.66, 0.045, 0.98, 0.62, 2.74, -0.45, darkBronzeMat, true, true);
  addBox(villa, 0.64, 0.032, 0.96, 0.62, 2.48, -0.45, champagneBrassMat, false, false);

  // Sophisticated Ground Floor Covered Entrance Portico & Main Double Pivot Door
  // Recessed entrance alcove surround in warm oak timber (front at z = +1.13)
  addBox(villa, 1.56, 1.26, 0.14, -0.18, -0.63, 1.06, timberMat, true, true);
  // Main architectural twin oak pivot door (front at z = +1.18)
  addBox(villa, 0.52, 1.16, 0.08, -0.44, -0.68, 1.14, timberMat, true, true);
  addBox(villa, 0.52, 1.16, 0.08, 0.08, -0.68, 1.14, timberMat, true, true);
  // Tall glowing glazed sidelights seated cleanly on timber surround front (z = +1.132)
  addWindowBay({ parent: villa, orientation: 'front', x: -0.82, y: -0.68, z: 1.132, width: 0.22, height: 1.16, bays: 1, depth: 0.08 });
  addWindowBay({ parent: villa, orientation: 'front', x: 0.46, y: -0.68, z: 1.132, width: 0.22, height: 1.16, bays: 1, depth: 0.08 });
  // Vertical champagne-brass entrance handles
  addBox(villa, 0.025, 0.58, 0.04, -0.25, -0.68, 1.20, champagneBrassMat);
  addBox(villa, 0.025, 0.58, 0.04, -0.11, -0.68, 1.20, champagneBrassMat);

  // Projecting Entrance Portico Canopy & Slim Twin Portico Columns
  addBox(villa, 2.26, 0.16, 0.88, -0.18, 0.08, 1.38, limestoneMat, true, true);
  addBox(villa, 2.12, 0.04, 0.78, -0.18, -0.01, 1.36, timberMat, false, true);
  addBox(villa, 0.22, gfHeight - 0.10, 0.22, -1.16, -0.61, 1.66, limestoneMat, true, true);
  addBox(villa, 0.22, gfHeight - 0.10, 0.22, 0.80, -0.61, 1.66, limestoneMat, true, true);
  addBox(villa, 0.26, 0.04, 0.26, -1.16, -1.24, 1.66, darkBronzeMat);
  addBox(villa, 0.26, 0.04, 0.26, 0.80, -1.24, 1.66, darkBronzeMat);

  // Warm vertical oak architectural louver screen on entrance-left pier
  for (let i = 0; i < 6; i += 1) {
    addBox(villa, 0.042, 1.24, 0.11, -1.42 + i * 0.075, -0.64, 1.15, timberMat, true, true);
  }

  // Ground Floor Windows Seated Flush on Exterior Surfaces (+0.002 pride offset)
  addWindowBay({ parent: villa, orientation: 'front', x: -2.28, y: -0.56, z: 1.352, width: 1.34, height: 1.16, bays: 2, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'left', x: -3.262, y: -0.56, z: 0.14, width: 1.62, height: 1.14, bays: 3, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'front', x: 1.98, y: -0.56, z: 0.782, width: 1.66, height: 1.16, bays: 3, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'right', x: 3.112, y: -0.56, z: -0.34, width: 1.44, height: 1.14, bays: 2, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'back', x: -0.95, y: -0.56, z: -1.552, width: 1.65, height: 1.12, bays: 3, depth: 0.10 });
  addWindowBay({ parent: villa, orientation: 'back', x: 2.02, y: -0.56, z: -1.462, width: 1.56, height: 1.12, bays: 3, depth: 0.10 });

  // =========================================================================
  // 3. INTER-STOREY CANTILEVERED BELT SLAB & WRAP BALCONY DECK (+0.16 -> +0.34)
  // =========================================================================
  // Left & Central Pavilion structural belt slab
  addBox(villa, 5.10, 0.18, 3.08, -0.84, 0.25, -0.02, limestoneMat, true, true);
  addBox(villa, 4.98, 0.03, 2.96, -0.84, 0.155, -0.02, timberMat, false, true);

  // Right Loggia & Open Sky Terrace structural slab
  addBox(villa, 2.52, 0.18, 2.74, 1.98, 0.25, -0.14, limestoneMat, true, true);
  addBox(villa, 2.40, 0.03, 2.60, 1.98, 0.155, -0.14, timberMat, false, true);

  // Clean Sculptural Cantilevered Master Balcony Deck across Center & Right Open Terrace
  addBox(villa, 4.26, 0.16, 0.88, 0.84, 0.24, 1.44, travertineMat, true, true);
  addBox(villa, 4.18, 0.03, 0.80, 0.84, 0.155, 1.44, timberMat, false, true);

  // Subtle warm soffit strip glow tucked under main balcony soffit
  addBox(villa, 3.85, 0.015, 0.03, 0.84, 0.142, 1.72, stepLedMat, false, false);

  // =========================================================================
  // 4. UPPER STOREY MASTER SUITE, TERRACE BALCONIES & GLASS RAILINGS (+0.34 -> +1.56)
  // =========================================================================
  const ufFloorY = 0.34;
  const ufHeight = 1.24;
  const ufCenterY = ufFloorY + ufHeight / 2; // 0.96

  // Left + Center Upper Master Pavilion (x: -3.22..+1.14, z: -1.43..+1.19)
  addBox(villa, 4.36, ufHeight, 2.62, -1.04, ufCenterY, -0.12, limestoneMat, true, true);

  // Sculptural Cantilevered Left Master Picture-Frame Volume (projects proudly to z = +1.52)
  addBox(villa, 1.94, ufHeight + 0.04, 0.44, -2.20, ufCenterY, 1.30, warmPlasterMat, true, true);
  // Crisp outer limestone picture-frame miter casing around cantilevered bay
  addBox(villa, 2.04, 0.08, 0.50, -2.20, ufFloorY + ufHeight + 0.04, 1.31, stoneAccentMat, true, true);
  addBox(villa, 2.04, 0.08, 0.50, -2.20, ufFloorY - 0.02, 1.31, stoneAccentMat, true, true);
  addBox(villa, 0.09, ufHeight + 0.10, 0.50, -3.18, ufCenterY + 0.01, 1.31, stoneAccentMat, true, true);
  addBox(villa, 0.09, ufHeight + 0.10, 0.50, -1.22, ufCenterY + 0.01, 1.31, stoneAccentMat, true, true);

  // Upper Left Facade Timber Vertical Cladding Feature Band
  addBox(villa, 0.70, ufHeight - 0.04, 0.08, -0.80, ufCenterY, 1.20, timberMat, true, true);

  // Right Upper Studio / Guest Wing (x: +0.93..+2.95, z: -1.48..+0.44)
  addBox(villa, 2.02, ufHeight, 1.92, 1.94, ufCenterY, -0.52, warmPlasterMat, true, true);
  addBox(villa, 0.16, ufHeight, 0.22, 2.91, ufCenterY, -1.36, stoneAccentMat, true, true);

  // Upper Storey Windows Seated Flush on Exterior Surfaces
  addWindowBay({ parent: villa, orientation: 'front', x: -2.20, y: ufCenterY, z: 1.522, width: 1.68, height: 1.04, bays: 3, depth: 0.09 });
  addWindowBay({ parent: villa, orientation: 'front', x: 0.12, y: ufCenterY - 0.02, z: 1.192, width: 1.14, height: 1.04, bays: 2, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'front', x: 1.94, y: ufCenterY - 0.02, z: 0.442, width: 1.62, height: 1.04, bays: 3, depth: 0.11 });

  addWindowBay({ parent: villa, orientation: 'left', x: -3.222, y: ufCenterY - 0.02, z: -0.05, width: 1.48, height: 1.02, bays: 2, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'right', x: 2.952, y: ufCenterY - 0.02, z: -0.34, width: 1.24, height: 1.02, bays: 2, depth: 0.11 });
  addWindowBay({ parent: villa, orientation: 'back', x: -1.65, y: ufCenterY - 0.02, z: -1.432, width: 1.54, height: 1.02, bays: 3, depth: 0.10 });
  addWindowBay({ parent: villa, orientation: 'back', x: 1.92, y: ufCenterY - 0.02, z: -1.482, width: 1.36, height: 1.02, bays: 2, depth: 0.10 });

  // Architectural Wood Louver Screen on Upper Terrace Wall Wing
  for (let i = 0; i < 5; i += 1) {
    addBox(villa, 0.04, 1.16, 0.10, 1.24 + i * 0.08, ufCenterY, 0.88, timberMat, true, true);
  }

  // Unified Continuous Glass Balcony Railing (Center Master Balcony + Right Open Roof Terrace)
  addGlassRailing(villa, -1.25, 1.86, 2.94, 1.86, 0.34, 0.44);
  addGlassRailing(villa, -1.25, 1.22, -1.25, 1.86, 0.34, 0.44);
  addGlassRailing(villa, 2.94, 1.86, 2.94, 0.44, 0.34, 0.44);

  // =========================================================================
  // 5. MODERN FLAT + SLIGHTLY SLOPED ROOF COMBINATION (+1.56 -> +2.24)
  // =========================================================================
  // A. Deep Architectural Flat Overhang Slab on Right Studio Wing
  addBox(villa, 2.58, 0.16, 2.48, 2.02, 1.66, -0.34, limestoneMat, true, true);
  addBox(villa, 2.42, 0.035, 2.34, 2.02, 1.57, -0.34, timberMat, false, true);
  addBox(villa, 2.34, 0.04, 2.24, 2.02, 1.755, -0.34, roofMetalMat, false, true);

  // Pergola timber rafters projecting over Right Upper Open Terrace
  addBox(villa, 2.40, 0.10, 0.12, 2.02, 1.65, 1.56, limestoneMat, true, true);
  for (let i = 0; i < 6; i += 1) {
    addBox(villa, 0.07, 0.08, 0.96, 1.05 + i * 0.38, 1.64, 1.12, timberMat, true, true);
  }

  // B. Main Slightly Sloped European Pavilion Roof (Left + Center Main Volume)
  const slopeSpanZ = 3.16;
  const slopePeakH = 0.56;
  const roofWidthX = 4.88;

  // Horizontal Overhang Eave & Timber Soffit Beneath Sloped Roof
  addBox(villa, roofWidthX, 0.11, slopeSpanZ, -1.04, 1.615, -0.06, limestoneMat, true, true);
  addBox(villa, roofWidthX - 0.16, 0.03, slopeSpanZ - 0.16, -1.04, 1.55, -0.06, timberMat, false, true);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-slopeSpanZ / 2, 0);
  roofShape.lineTo(0, slopePeakH);
  roofShape.lineTo(slopeSpanZ / 2, 0);
  roofShape.lineTo(slopeSpanZ / 2, 0.07);
  roofShape.lineTo(0, slopePeakH + 0.07);
  roofShape.lineTo(-slopeSpanZ / 2, 0.07);
  roofShape.closePath();

  const gableFillShape = new THREE.Shape();
  gableFillShape.moveTo(-slopeSpanZ / 2 + 0.16, 0);
  gableFillShape.lineTo(0, slopePeakH - 0.02);
  gableFillShape.lineTo(slopeSpanZ / 2 - 0.16, 0);
  gableFillShape.closePath();

  const roofGeom = trackGeom(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: roofWidthX + 0.08,
      bevelEnabled: false,
    })
  );
  const slopedRoofMesh = new THREE.Mesh(roofGeom, roofMetalMat);
  slopedRoofMesh.rotation.y = Math.PI / 2;
  slopedRoofMesh.position.set(-1.04 - (roofWidthX + 0.08) / 2, 1.67, -0.06);
  slopedRoofMesh.castShadow = true;
  slopedRoofMesh.receiveShadow = true;
  villa.add(slopedRoofMesh);

  const gableGeom = trackGeom(
    new THREE.ExtrudeGeometry(gableFillShape, {
      depth: roofWidthX - 0.34,
      bevelEnabled: false,
    })
  );
  const gableFillMesh = new THREE.Mesh(gableGeom, limestoneMat);
  gableFillMesh.rotation.y = Math.PI / 2;
  gableFillMesh.position.set(-1.04 - (roofWidthX - 0.34) / 2, 1.67, -0.06);
  gableFillMesh.castShadow = true;
  gableFillMesh.receiveShadow = true;
  villa.add(gableFillMesh);

  const fasciaShape = new THREE.Shape();
  fasciaShape.moveTo(-slopeSpanZ / 2 - 0.03, -0.02);
  fasciaShape.lineTo(0, slopePeakH + 0.02);
  fasciaShape.lineTo(slopeSpanZ / 2 + 0.03, -0.02);
  fasciaShape.lineTo(slopeSpanZ / 2 + 0.03, 0.085);
  fasciaShape.lineTo(0, slopePeakH + 0.105);
  fasciaShape.lineTo(-slopeSpanZ / 2 - 0.03, 0.085);
  fasciaShape.closePath();

  const fasciaGeom = trackGeom(
    new THREE.ExtrudeGeometry(fasciaShape, {
      depth: 0.09,
      bevelEnabled: false,
    })
  );
  const leftFascia = new THREE.Mesh(fasciaGeom, limestoneMat);
  leftFascia.rotation.y = Math.PI / 2;
  leftFascia.position.set(-1.04 - roofWidthX / 2 - 0.05, 1.66, -0.06);
  leftFascia.castShadow = true;
  villa.add(leftFascia);

  const rightFascia = new THREE.Mesh(fasciaGeom, limestoneMat);
  rightFascia.rotation.y = Math.PI / 2;
  rightFascia.position.set(-1.04 + roofWidthX / 2 - 0.04, 1.66, -0.06);
  rightFascia.castShadow = true;
  villa.add(rightFascia);

  // Crisp champagne-bronze architectural ridge cap beam along top apex of sloped roof
  addBox(villa, roofWidthX + 0.12, 0.055, 0.14, -1.04, 1.67 + slopePeakH + 0.065, -0.06, champagneBrassMat, true, true);

  // =========================================================================
  // 6. ARCHITECTURAL PLANTERS, TERRACE GREENERY & SPECIMEN TREES
  // =========================================================================
  addBox(villa, 1.72, 0.28, 0.54, -2.42, -1.16, 1.84, stoneAccentMat, true, true);
  addBox(villa, 1.60, 0.05, 0.44, -2.42, -1.035, 1.84, soilMat, false, true);

  addBox(villa, 1.88, 0.28, 0.56, 2.18, -1.16, 1.76, stoneAccentMat, true, true);
  addBox(villa, 1.76, 0.05, 0.46, 2.18, -1.035, 1.76, soilMat, false, true);

  addShrub(villa, -2.92, -1.02, 1.84, 0.17, foliageDeepMat);
  addShrub(villa, -2.45, -1.02, 1.82, 0.20, foliageMidMat);
  addShrub(villa, -1.96, -1.02, 1.85, 0.16, foliageLightMat);

  addShrub(villa, 1.56, -1.02, 1.76, 0.18, foliageMidMat);
  addShrub(villa, 2.04, -1.02, 1.75, 0.19, foliageLightMat);
  addShrub(villa, 2.55, -1.02, 1.77, 0.17, foliageDeepMat);

  addOrnamentalTree(villa, -3.52, -1.26, 1.38, 1.18, 'olive');
  addOrnamentalTree(villa, -3.56, -1.26, -0.92, 1.24, 'cypress');
  addOrnamentalTree(villa, 3.42, -1.26, 1.22, 1.08, 'olive');
  addOrnamentalTree(villa, 3.48, -1.26, -0.78, 1.20, 'cypress');

  [-1.42, 1.06].forEach((bx) => {
    addBox(villa, 0.07, 0.34, 0.07, bx, -1.11, 2.52, darkBronzeMat, true, false);
    addBox(villa, 0.065, 0.05, 0.065, bx, -0.96, 2.52, stepLedMat, false, false);
  });

  villa.position.set(0.0, 0.12, 0.0);

  return villa;
}

export default function LuxuryVilla3D() {
  const hostRef = useRef(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.position = 'relative';
    renderer.domElement.style.zIndex = '2';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, 1.2, 0.1, 100);
    const lookTarget = new THREE.Vector3(0, 0.08, 0);

    const hemiLight = new THREE.HemisphereLight(0xfff9ee, 0x5c5244, 1.22);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.0);
    keyLight.position.set(6.5, 11.5, 10.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -5.8;
    keyLight.shadow.camera.right = 5.8;
    keyLight.shadow.camera.top = 5.0;
    keyLight.shadow.camera.bottom = -4.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.028;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdfe8f6, 0.92);
    fillLight.position.set(-8.5, 4.5, 7.5);
    scene.add(fillLight);

    // Full 360-degree rear & underside studio illumination so back/top/low views read cleanly
    const backFillLight = new THREE.DirectionalLight(0xfff0da, 1.15);
    backFillLight.position.set(0.5, 7.5, -10.5);
    scene.add(backFillLight);

    const rimLeftLight = new THREE.DirectionalLight(0xf6dfb8, 0.72);
    rimLeftLight.position.set(-9.0, 6.0, -5.5);
    scene.add(rimLeftLight);

    const rimRightLight = new THREE.DirectionalLight(0xf4d8ad, 0.70);
    rimRightLight.position.set(9.0, 5.5, -5.5);
    scene.add(rimRightLight);

    const bottomBounceLight = new THREE.DirectionalLight(0xeadcc7, 0.58);
    bottomBounceLight.position.set(0, -8.0, 5.0);
    scene.add(bottomBounceLight);

    const porticoWarmLight = new THREE.PointLight(0xffd79e, 1.35, 6.5, 1.8);
    porticoWarmLight.position.set(-0.18, -0.35, 1.45);
    scene.add(porticoWarmLight);

    const disposables = {
      geometries: [],
      materials: [],
      textures: [],
    };

    const villaGroup = buildLuxuryVilla(disposables);
    scene.add(villaGroup);

    // Elevated three-quarter architectural default camera framing
    const DEFAULT_AZIMUTH = THREE.MathUtils.degToRad(-18);
    const DEFAULT_ELEVATION = THREE.MathUtils.degToRad(21.5);
    // Wide vertical range: -18 deg upward low-angle through +80 deg top-down roof plan view
    const MIN_ELEVATION = THREE.MathUtils.degToRad(-18.0);
    const MAX_ELEVATION = THREE.MathUtils.degToRad(80.0);

    // Intro cinematic sweep start pose (higher aerial 3/4 gliding into default view)
    const INTRO_DURATION = 1.85;
    const INTRO_START_AZIMUTH = THREE.MathUtils.degToRad(-40);
    const INTRO_START_ELEVATION = THREE.MathUtils.degToRad(34.0);
    const INTRO_START_DIST_MULT = 1.16;

    let baseCamDistance = 13.4;

    const cameraState = {
      currentAz: prefersReducedMotion ? DEFAULT_AZIMUTH : INTRO_START_AZIMUTH,
      currentEl: prefersReducedMotion ? DEFAULT_ELEVATION : INTRO_START_ELEVATION,
      currentDistMult: prefersReducedMotion ? 1.0 : INTRO_START_DIST_MULT,
      targetAz: DEFAULT_AZIMUTH,
      targetEl: DEFAULT_ELEVATION,
      active: false,
      dragging: false,
      hasInteracted: false,
      dragStartX: 0,
      dragStartY: 0,
      dragOriginAz: DEFAULT_AZIMUTH,
      dragOriginEl: DEFAULT_ELEVATION,
    };

    let touchHoldTimer = 0;

    const applyCameraOrbit = () => {
      const el = THREE.MathUtils.clamp(cameraState.currentEl, MIN_ELEVATION, MAX_ELEVATION);
      const radius = baseCamDistance * cameraState.currentDistMult;
      const cosEl = Math.cos(el);

      camera.position.set(
        lookTarget.x + radius * cosEl * Math.sin(cameraState.currentAz),
        lookTarget.y + radius * Math.sin(el),
        lookTarget.z + radius * cosEl * Math.cos(cameraState.currentAz)
      );
      camera.lookAt(lookTarget);
      camera.updateProjectionMatrix();
    };

    let isInViewport = true;
    let animFrameId = 0;
    let introElapsed = 0;
    let prevNow = performance.now();

    const updateSize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      const aspect = width / height;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75));
      renderer.setSize(width, height, false);
      camera.aspect = aspect;

      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      const tanHalfFov = Math.tan(fovRad / 2);

      // Reserve clean margin across full 360-deg azimuth and -18..+80 deg elevation without clipping
      const halfSpanW = 5.10;
      const halfSpanH = 2.75;
      const distForWidth = halfSpanW / (tanHalfFov * aspect);
      const distForHeight = halfSpanH / tanHalfFov;
      baseCamDistance = Math.max(13.6, distForWidth, distForHeight);

      applyCameraOrbit();
      wakeLoop();
    };

    const stepCamera = (dt) => {
      if (prefersReducedMotion) {
        cameraState.currentAz = DEFAULT_AZIMUTH;
        cameraState.currentEl = DEFAULT_ELEVATION;
        cameraState.currentDistMult = 1.0;
        applyCameraOrbit();
        return false;
      }

      if (!cameraState.hasInteracted && introElapsed < INTRO_DURATION) {
        introElapsed = Math.min(introElapsed + dt, INTRO_DURATION);
        const t = introElapsed / INTRO_DURATION;
        const ease = 1 - Math.pow(1 - t, 3);
        cameraState.currentAz = THREE.MathUtils.lerp(INTRO_START_AZIMUTH, DEFAULT_AZIMUTH, ease);
        cameraState.currentEl = THREE.MathUtils.lerp(INTRO_START_ELEVATION, DEFAULT_ELEVATION, ease);
        cameraState.currentDistMult = THREE.MathUtils.lerp(INTRO_START_DIST_MULT, 1.0, ease);
        applyCameraOrbit();
        return true;
      }

      const dampingRate = cameraState.active ? 10.5 : 3.8;
      const damping = 1 - Math.exp(-dampingRate * dt);
      const dAz = cameraState.targetAz - cameraState.currentAz;
      const dEl = cameraState.targetEl - cameraState.currentEl;
      const dDist = 1.0 - cameraState.currentDistMult;

      cameraState.currentAz += dAz * damping;
      cameraState.currentEl += dEl * damping;
      cameraState.currentDistMult += dDist * damping;
      applyCameraOrbit();

      return (
        cameraState.active ||
        cameraState.dragging ||
        Math.abs(dAz) > 0.0002 ||
        Math.abs(dEl) > 0.0002 ||
        Math.abs(dDist) > 0.0004
      );
    };

    const tick = (now) => {
      animFrameId = 0;
      const dt = Math.min((now - prevNow) / 1000, 0.25);
      prevNow = now;

      if (!isInViewport || document.hidden) return;

      const keepAnimating = stepCamera(dt);
      renderer.render(scene, camera);
      if (keepAnimating) {
        animFrameId = window.requestAnimationFrame(tick);
      }
    };

    function wakeLoop() {
      if (!animFrameId && isInViewport && !document.hidden) {
        prevNow = performance.now();
        animFrameId = window.requestAnimationFrame(tick);
      }
    }

    updateSize();

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateSize);
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', updateSize);
    }

    // Hover mode: sweeping cursor across container spans full 360 deg (-180..+180) horizontally
    // and -14 deg (bottom) to +74 deg (top-down aerial) vertically.
    const updateTargetFromHover = (clientX, clientY) => {
      if (prefersReducedMotion || cameraState.dragging) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = THREE.MathUtils.clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1);

      cameraState.hasInteracted = true;
      cameraState.active = true;

      // Full 360-degree horizontal orbit across container width
      cameraState.targetAz = DEFAULT_AZIMUTH + nx * Math.PI;

      // Unmistakable up/down vertical orbit: cursor up -> +74 deg top view; cursor down -> -14 deg upward view
      const elOffset = ny < 0 ? -ny * THREE.MathUtils.degToRad(52.5) : -ny * THREE.MathUtils.degToRad(35.5);
      cameraState.targetEl = THREE.MathUtils.clamp(DEFAULT_ELEVATION + elOffset, MIN_ELEVATION, MAX_ELEVATION);
      wakeLoop();
    };

    const resetToDefaultPose = () => {
      cameraState.active = false;
      cameraState.dragging = false;
      container.style.cursor = 'grab';

      // Wrap currentAz nearest to DEFAULT_AZIMUTH so resetting after full 360+ spins never unwinds awkwardly
      const twoPi = Math.PI * 2;
      const delta = ((((cameraState.currentAz - DEFAULT_AZIMUTH) % twoPi) + twoPi * 1.5) % twoPi) - Math.PI;
      cameraState.currentAz = DEFAULT_AZIMUTH + delta;
      cameraState.targetAz = DEFAULT_AZIMUTH;
      cameraState.targetEl = DEFAULT_ELEVATION;
      wakeLoop();
    };

    const handlePointerEnter = (e) => {
      window.clearTimeout(touchHoldTimer);
      if (e.pointerType === 'mouse' && !cameraState.dragging) {
        updateTargetFromHover(e.clientX, e.clientY);
      }
    };

    const handlePointerDown = (e) => {
      if (prefersReducedMotion) return;
      window.clearTimeout(touchHoldTimer);
      cameraState.hasInteracted = true;
      cameraState.active = true;
      cameraState.dragging = true;
      cameraState.dragStartX = e.clientX;
      cameraState.dragStartY = e.clientY;
      cameraState.dragOriginAz = cameraState.targetAz;
      cameraState.dragOriginEl = cameraState.targetEl;
      container.style.cursor = 'grabbing';
      try {
        container.setPointerCapture(e.pointerId);
      } catch {}
      wakeLoop();
    };

    const handlePointerMove = (e) => {
      if (prefersReducedMotion) return;
      window.clearTimeout(touchHoldTimer);

      if (cameraState.dragging) {
        const rect = container.getBoundingClientRect();
        const w = Math.max(rect.width, 1);
        const h = Math.max(rect.height, 1);
        const dx = e.clientX - cameraState.dragStartX;
        const dy = e.clientY - cameraState.dragStartY;

        // Unbounded full 360+ degree horizontal drag & wide up/down elevation drag
        cameraState.targetAz = cameraState.dragOriginAz + (dx / w) * (Math.PI * 2.2);
        cameraState.targetEl = THREE.MathUtils.clamp(
          cameraState.dragOriginEl - (dy / h) * THREE.MathUtils.degToRad(115),
          MIN_ELEVATION,
          MAX_ELEVATION
        );
        wakeLoop();
        return;
      }

      if (e.pointerType === 'mouse') {
        updateTargetFromHover(e.clientX, e.clientY);
      }
    };

    const handlePointerUp = (e) => {
      if (!cameraState.dragging) return;
      cameraState.dragging = false;
      container.style.cursor = 'grab';
      try {
        if (container.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      } catch {}

      if (e.pointerType !== 'mouse') {
        window.clearTimeout(touchHoldTimer);
        touchHoldTimer = window.setTimeout(resetToDefaultPose, 1200);
      }
      wakeLoop();
    };

    const handlePointerLeave = () => {
      if (cameraState.dragging) return;
      window.clearTimeout(touchHoldTimer);
      resetToDefaultPose();
    };

    const handlePointerCancel = (e) => {
      cameraState.dragging = false;
      container.style.cursor = 'grab';
      try {
        if (container.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      } catch {}
      window.clearTimeout(touchHoldTimer);
      resetToDefaultPose();
    };

    // Attach pointer tracking ONLY to the 3D design container (never window, body, or Hero)
    container.addEventListener('pointerenter', handlePointerEnter, { passive: true });
    container.addEventListener('pointerdown', handlePointerDown, { passive: true });
    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerup', handlePointerUp, { passive: true });
    container.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          isInViewport = entries.some((entry) => entry.isIntersecting);
          if (isInViewport) wakeLoop();
        },
        { threshold: 0.04 }
      );
      intersectionObserver.observe(container);
    }

    stepCamera(0);
    renderer.render(scene, camera);
    wakeLoop();

    const handleMotionChange = (e) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) {
        cameraState.currentAz = DEFAULT_AZIMUTH;
        cameraState.currentEl = DEFAULT_ELEVATION;
        cameraState.currentDistMult = 1.0;
      }
      applyCameraOrbit();
      renderer.render(scene, camera);
    };

    if (motionQuery.addEventListener) {
      motionQuery.addEventListener('change', handleMotionChange);
    } else if (motionQuery.addListener) {
      motionQuery.addListener(handleMotionChange);
    }

    return () => {
      window.cancelAnimationFrame(animFrameId);
      window.clearTimeout(touchHoldTimer);
      container.removeEventListener('pointerenter', handlePointerEnter);
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerup', handlePointerUp);
      container.removeEventListener('pointercancel', handlePointerCancel);
      container.removeEventListener('pointerleave', handlePointerLeave);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener('resize', updateSize);
      if (intersectionObserver) intersectionObserver.disconnect();
      if (motionQuery.removeEventListener) {
        motionQuery.removeEventListener('change', handleMotionChange);
      } else if (motionQuery.removeListener) {
        motionQuery.removeListener(handleMotionChange);
      }

      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '300px',
        cursor: 'grab',
      }}
      aria-label="Interactive 3D Modern European Luxury Villa architectural showcase"
    >
      <svg
        viewBox="0 0 660 550"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 1,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        <circle
          cx="330"
          cy="275"
          r="212"
          stroke="rgba(209, 178, 124, 0.22)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx="330"
          cy="275"
          r="158"
          stroke="rgba(209, 178, 124, 0.14)"
          strokeWidth="0.9"
        />
        <line
          x1="44"
          y1="275"
          x2="616"
          y2="275"
          stroke="rgba(209, 178, 124, 0.15)"
          strokeWidth="0.85"
          strokeDasharray="3 5"
        />
        <line
          x1="330"
          y1="28"
          x2="330"
          y2="522"
          stroke="rgba(209, 178, 124, 0.15)"
          strokeWidth="0.85"
          strokeDasharray="3 5"
        />
        <path
          d="M 88 86 L 106 86 M 88 86 L 88 104 M 572 86 L 554 86 M 572 86 L 572 104 M 88 464 L 106 464 M 88 464 L 88 446 M 572 464 L 554 464 M 572 464 L 572 446"
          stroke="rgba(209, 178, 124, 0.24)"
          strokeWidth="1"
        />
        <line
          x1="120"
          y1="448"
          x2="540"
          y2="448"
          stroke="rgba(209, 178, 124, 0.24)"
          strokeWidth="0.9"
        />
        <path
          d="M 120 443 L 120 453 M 330 444 L 330 452 M 540 443 L 540 453"
          stroke="rgba(209, 178, 124, 0.26)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
