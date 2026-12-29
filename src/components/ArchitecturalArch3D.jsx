import { useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';

function createLimestoneTexture() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // Warm matte ivory limestone base (material color stays white so texture stays bright ivory)
  ctx.fillStyle = '#f4f0e6';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random helper for consistent stone grain across renders
  let seed = 48271;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle mineral stone variation patches
  for (let i = 0; i < 4200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const tone = rand() > 0.5 ? 'rgba(255, 251, 244, 0.24)' : 'rgba(178, 168, 150, 0.16)';
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,40,40,0.08)';
    bCtx.fillRect(x, y, r * 1.4, 1);
  }

  // Subtle architectural stone panel / construction joint lines
  const rows = [0, 256, 512, 768];
  const cols = [0, 341, 682];

  ctx.strokeStyle = 'rgba(155, 145, 128, 0.26)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = 'rgba(35, 35, 35, 0.55)';
  bCtx.lineWidth = 2.5;

  for (const ry of rows) {
    ctx.beginPath();
    ctx.moveTo(0, ry + 0.5);
    ctx.lineTo(size, ry + 0.5);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(0, ry + 0.5);
    bCtx.lineTo(size, ry + 0.5);
    bCtx.stroke();
  }

  for (const cx of cols) {
    ctx.beginPath();
    ctx.moveTo(cx + 0.5, 0);
    ctx.lineTo(cx + 0.5, size);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(cx + 0.5, 0);
    bCtx.lineTo(cx + 0.5, size);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(1.25, 1.25);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.25, 1.25);

  return { map, bumpMap };
}

function createTiledFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e6dfd0';
  ctx.fillRect(0, 0, size, size);

  const grid = 128;
  ctx.strokeStyle = 'rgba(150, 140, 122, 0.42)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= size; p += grid) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(2.2, 2.2);
  return tex;
}

function createShadowDiscTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  grad.addColorStop(0.52, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds an extruded architectural portal wall with a semicircular arch opening.
 */
function createArchBayGeometry({ outerW, outerH, archHalfW, springY, depth, bevel = true }) {
  const hw = outerW / 2;
  const outer = new THREE.Shape();
  outer.moveTo(-hw, 0);
  outer.lineTo(hw, 0);
  outer.lineTo(hw, outerH);
  outer.lineTo(-hw, outerH);
  outer.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-archHalfW, 0);
  hole.lineTo(-archHalfW, springY);
  hole.absarc(0, springY, archHalfW, Math.PI, 0, true);
  hole.lineTo(archHalfW, 0);
  hole.lineTo(-archHalfW, 0);
  outer.holes.push(hole);

  return new THREE.ExtrudeGeometry(outer, {
    depth,
    curveSegments: 64,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.012 : 0,
    bevelSize: bevel ? 0.01 : 0,
    bevelSegments: bevel ? 2 : 1,
  });
}

/**
 * Builds a slim projecting front archivolt surround ring + side jamb pilasters.
 */
function createArchTrimGeometry({ innerR, outerR, springY, depth }) {
  const trim = new THREE.Shape();
  trim.moveTo(-outerR, 0);
  trim.lineTo(-outerR, springY);
  trim.absarc(0, springY, outerR, Math.PI, 0, true);
  trim.lineTo(outerR, 0);
  trim.lineTo(innerR, 0);
  trim.lineTo(innerR, springY);
  trim.absarc(0, springY, innerR, 0, Math.PI, false);
  trim.lineTo(-innerR, 0);
  trim.closePath();

  return new THREE.ExtrudeGeometry(trim, {
    depth,
    curveSegments: 64,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

export default function ArchitecturalArch3D({ className = '', style }) {
  const containerRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);
  const clipUid = useId().replace(/:/g, '');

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
      setWebglReady(false);
      return undefined;
    }

    const disposables = {
      geometries: [],
      materials: [],
      textures: [],
    };
    const trackGeo = (g) => {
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = 'relative';
    renderer.domElement.style.zIndex = '2';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(0, 1.68, 9.5);
    camera.lookAt(0, 1.36, 0);

    // Sculptural Architectural Gallery Lighting (velvety museum ambient + soft top key)
    const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0x302b24, 1.14);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ed, 1.32);
    keyLight.position.set(2.2, 5.6, 7.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -0.9;
    keyLight.shadow.bias = -0.0002;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf0f4fa, 0.86);
    fillLight.position.set(-4.6, 2.4, 4.4);
    scene.add(fillLight);

    const rimLeft = new THREE.DirectionalLight(0xfbeed6, 0.56);
    rimLeft.position.set(-4.4, 3.2, -2.8);
    scene.add(rimLeft);

    const rimRight = new THREE.DirectionalLight(0xfbeed6, 0.54);
    rimRight.position.set(4.4, 3.0, -2.8);
    scene.add(rimRight);

    // Textures & Materials
    const limestone = createLimestoneTexture();
    trackTex(limestone.map);
    trackTex(limestone.bumpMap);

    const tileFloorTex = trackTex(createTiledFloorTexture());
    const shadowDiscTex = trackTex(createShadowDiscTexture());

    const ivoryMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: limestone.map,
        bumpMap: limestone.bumpMap,
        bumpScale: 0.008,
        roughness: 0.85,
        metalness: 0.02,
      })
    );

    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: limestone.map,
        bumpMap: limestone.bumpMap,
        bumpScale: 0.006,
        roughness: 0.82,
        metalness: 0.02,
      })
    );

    const recessMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeae4d8,
        map: limestone.map,
        bumpMap: limestone.bumpMap,
        bumpScale: 0.008,
        roughness: 0.9,
        metalness: 0.01,
      })
    );

    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7f3ea,
        map: tileFloorTex,
        roughness: 0.82,
        metalness: 0.02,
      })
    );

    // Root Pivot centered at world origin height so rotation turns cleanly around center axis
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, 0);
    scene.add(pivot);

    const archGroup = new THREE.Group();
    pivot.add(archGroup);

    const addShadowedMesh = (geometry, material, x = 0, y = 0, z = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      archGroup.add(mesh);
      return mesh;
    };

    // 1. Concentric Nested Semicircular Arches inside Rectangular Monolith (W=3.24, H=3.08, D=2.20)
    const baySpecs = [
      { archHalfW: 1.12, springY: 1.56, zStart: 0.64, depth: 0.46, mat: ivoryMat },
      { archHalfW: 0.97, springY: 1.44, zStart: 0.18, depth: 0.46, mat: ivoryMat },
      { archHalfW: 0.82, springY: 1.32, zStart: -0.28, depth: 0.46, mat: recessMat },
      { archHalfW: 0.67, springY: 1.20, zStart: -0.74, depth: 0.46, mat: recessMat },
    ];

    baySpecs.forEach((bay) => {
      const geo = trackGeo(
        createArchBayGeometry({
          outerW: 3.24,
          outerH: 3.08,
          archHalfW: bay.archHalfW,
          springY: bay.springY,
          depth: bay.depth,
          bevel: bay === baySpecs[0],
        })
      );
      addShadowedMesh(geo, bay.mat, 0, 0, bay.zStart);
    });

    // Front projecting arch trim molding
    const trimGeo = trackGeo(
      createArchTrimGeometry({
        innerR: 1.11,
        outerR: 1.19,
        springY: 1.56,
        depth: 0.045,
      })
    );
    addShadowedMesh(trimGeo, trimMat, 0, 0, 1.095);

    // Solid rear limestone wall closing the pavilion depth cleanly
    const backWallGeo = trackGeo(new THREE.BoxGeometry(3.24, 3.08, 0.36));
    addShadowedMesh(backWallGeo, recessMat, 0, 1.54, -0.92);

    // Subtle vertical sanctuary panel ribs on the recessed back apse wall
    const ribGeo = trackGeo(new THREE.BoxGeometry(0.032, 2.05, 0.03));
    addShadowedMesh(ribGeo, trimMat, -0.22, 1.02, -0.73);
    addShadowedMesh(ribGeo, trimMat, 0.22, 1.02, -0.73);

    // 2. Recessed Tiled Stone Floor extending cleanly through all arch bays
    const floorGeo = trackGeo(new THREE.BoxGeometry(2.34, 0.03, 1.88));
    addShadowedMesh(floorGeo, floorMat, 0, 0.015, 0.18);

    // 3. Flush Architectural Top Slab Seam matching crisp monolithic silhouette
    const corniceGeo = trackGeo(new THREE.BoxGeometry(3.24, 0.02, 2.20));
    addShadowedMesh(corniceGeo, trimMat, 0, 3.08, 0.0);

    // 4. Three Wide Layered Platform Steps at the Bottom (projecting symmetrically front + left + right)
    const steps = [
      { w: 3.54, d: 2.50, h: 0.115, y: -0.057, z: 0.04 },
      { w: 3.88, d: 2.78, h: 0.115, y: -0.172, z: 0.07 },
      { w: 4.24, d: 3.08, h: 0.125, y: -0.292, z: 0.10 },
    ];
    steps.forEach((step) => {
      const geo = trackGeo(new THREE.BoxGeometry(step.w, step.h, step.d));
      addShadowedMesh(geo, trimMat, 0, step.y, step.z);
    });

    // Subtle crisp architectural limestone joint seams across front pilasters, lintel & side returns
    const seamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xa89f8f,
        transparent: true,
        opacity: 0.34,
      })
    );
    const addSeam = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), seamMat);
      m.position.set(x, y, z);
      archGroup.add(m);
    };
    [0.78, 1.56].forEach((sy) => {
      // Front pier horizontal panel seams strictly on solid flanking piers (x outside arch opening)
      addSeam(0.42, 0.006, 0.004, -1.40, sy, 1.112);
      addSeam(0.42, 0.006, 0.004, 1.40, sy, 1.112);
    });
    // Subtle full-width frieze seam above the arch crown (crown = 2.68)
    addSeam(3.22, 0.006, 0.004, 0, 2.86, 1.112);
    // Left & right 3D side return ashlar seams visible during left/right rotation
    [0.78, 1.56, 2.34].forEach((sy) => {
      addSeam(0.004, 0.006, 2.18, -1.622, sy, 0);
      addSeam(0.004, 0.006, 2.18, 1.622, sy, 0);
    });
    // Vertical stone joint on side return walls
    addSeam(0.004, 3.06, 0.006, -1.622, 1.54, 0);
    addSeam(0.004, 3.06, 0.006, 1.622, 1.54, 0);

    // Soft grounded shadow plane underneath bottom platform
    const shadowPlaneGeo = trackGeo(new THREE.PlaneGeometry(5.8, 4.4));
    const shadowPlaneMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowDiscTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.358, 0.1);
    pivot.add(shadowPlane);

    // Sizing & Responsive Camera Framing
    const updateSize = () => {
      const w = container.clientWidth || 580;
      const h = container.clientHeight || 483;
      const aspect = w / Math.max(h, 1);
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      // Keep the entire 3-step wide arch inside frame at peak +-25deg turn across mobile/tablet/desktop
      const distFactor = aspect < 1.15 ? 1.15 / Math.max(aspect, 0.75) : 1;
      camera.position.set(0, 1.68, 9.5 * distFactor);
      camera.lookAt(0, 1.36, 0);
      camera.updateProjectionMatrix();
    };
    updateSize();

    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    resizeObs?.observe(container);

    // Pause animation loop offscreen for zero idle CPU/GPU cost
    let isVisible = true;
    const visObs =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              isVisible = Boolean(entry?.isIntersecting);
            },
            { rootMargin: '120px 0px' }
          )
        : null;
    visObs?.observe(container);

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReduced = Boolean(motionQuery?.matches);
    const onMotionChange = (e) => {
      prefersReduced = Boolean(e.matches);
    };
    motionQuery?.addEventListener?.('change', onMotionChange);

    // Subtle pointer-responsive tilt & horizontal yaw blend
    const pointer = { nx: 0, ny: 0, active: false };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.nx = 0;
      pointer.ny = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothYaw = -0.26;
    let smoothPitch = 0.035;

    // Smooth ~11.2s continuous left-to-right-to-left 3D rotation (+-25deg)
    const MAX_AUTO_YAW = 0.44;
    const YAW_OMEGA = (Math.PI * 2) / 11.2;

    const renderFrame = (now) => {
      rafId = requestAnimationFrame(renderFrame);
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (!isVisible) return;

      if (prefersReduced) {
        smoothYaw = -0.28;
        smoothPitch = 0.04;
      } else {
        elapsed += dt;
        const autoYaw = Math.sin(elapsed * YAW_OMEGA - 0.65) * MAX_AUTO_YAW;
        const autoPitch = 0.04 + Math.cos(elapsed * YAW_OMEGA) * 0.032;

        const cursorYaw = pointer.active ? pointer.nx * 0.22 : 0;
        const cursorPitch = pointer.active ? pointer.ny * 0.08 : 0;

        const targetYaw = autoYaw + cursorYaw;
        const targetPitch = autoPitch + cursorPitch;

        const blend = 1 - Math.exp(-5.4 * dt);
        smoothYaw += (targetYaw - smoothYaw) * blend;
        smoothPitch += (targetPitch - smoothPitch) * blend;
      }

      archGroup.rotation.y = smoothYaw;
      archGroup.rotation.x = smoothPitch;
      renderer.render(scene, camera);
    };

    // Paint initial frame synchronously so first paint is never blank
    archGroup.rotation.y = smoothYaw;
    archGroup.rotation.x = smoothPitch;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      visObs?.disconnect();
      motionQuery?.removeEventListener?.('change', onMotionChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);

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
      ref={containerRef}
      className={`arch-3d-root ${className}`.trim()}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
      role="img"
      aria-label="Interactive 3D matte ivory architectural arch showcase rotating left to right"
    >
      {/* Understated architectural drafting circles, ticks & construction lines */}
      <svg
        viewBox="0 0 600 500"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        <defs>
          <radialGradient id={`${clipUid}-glow`} cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor="rgba(232, 212, 170, 0.14)" />
            <stop offset="55%" stopColor="rgba(200, 169, 110, 0.04)" />
            <stop offset="100%" stopColor="rgba(8, 8, 10, 0)" />
          </radialGradient>
        </defs>

        <rect width="600" height="500" fill={`url(#${clipUid}-glow)`} />

        {/* Overhead technical arc & geometry guide circles */}
        <circle
          cx="300"
          cy="245"
          r="194"
          fill="none"
          stroke="rgba(224, 202, 158, 0.24)"
          strokeWidth="1"
        />
        <circle
          cx="300"
          cy="245"
          r="148"
          fill="none"
          stroke="rgba(224, 202, 158, 0.17)"
          strokeWidth="0.9"
          strokeDasharray="4 6"
        />

        {/* Vertical axis dashed centerline */}
        <line
          x1="300"
          y1="26"
          x2="300"
          y2="462"
          stroke="rgba(224, 202, 158, 0.24)"
          strokeWidth="0.9"
          strokeDasharray="4 5"
        />

        {/* Horizontal springing & datum construction lines */}
        <line
          x1="56"
          y1="242"
          x2="544"
          y2="242"
          stroke="rgba(224, 202, 158, 0.2)"
          strokeWidth="0.9"
          strokeDasharray="4 6"
        />
        <line
          x1="44"
          y1="428"
          x2="556"
          y2="428"
          stroke="rgba(224, 202, 158, 0.3)"
          strokeWidth="1"
        />

        {/* Right-side elevation measurement ruler with ticks */}
        <line
          x1="534"
          y1="82"
          x2="534"
          y2="428"
          stroke="rgba(224, 202, 158, 0.28)"
          strokeWidth="0.9"
        />
        <line x1="526" y1="82" x2="542" y2="82" stroke="rgba(224, 202, 158, 0.34)" strokeWidth="1" />
        <line x1="528" y1="242" x2="540" y2="242" stroke="rgba(224, 202, 158, 0.3)" strokeWidth="1" />
        <line x1="526" y1="428" x2="542" y2="428" stroke="rgba(224, 202, 158, 0.34)" strokeWidth="1" />

        {/* Left & top drafting corner registration marks */}
        <line x1="92" y1="74" x2="92" y2="96" stroke="rgba(224, 202, 158, 0.3)" strokeWidth="0.9" />
        <line x1="81" y1="85" x2="103" y2="85" stroke="rgba(224, 202, 158, 0.3)" strokeWidth="0.9" />

        {/* Bottom plinth base ticks */}
        <line x1="78" y1="446" x2="522" y2="446" stroke="rgba(224, 202, 158, 0.28)" strokeWidth="0.9" />
        <line x1="78" y1="439" x2="78" y2="453" stroke="rgba(224, 202, 158, 0.34)" strokeWidth="1" />
        <line x1="522" y1="439" x2="522" y2="453" stroke="rgba(224, 202, 158, 0.34)" strokeWidth="1" />
      </svg>

      {!webglReady && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            color: 'rgba(244, 239, 227, 0.72)',
            fontSize: '0.85rem',
          }}
        >
          Interactive 3D Architectural Model
        </div>
      )}
    </div>
  );
}
