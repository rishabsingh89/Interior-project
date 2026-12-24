/**
 * Generates and caches lightweight progressive multi-scale edge extensions for
 * portrait, square, and ultra-wide architectural images so every photo presents
 * cohesively inside a 16:9 container without black bars, mirrored buildings,
 * heavy blur soup, or horizontal streak artifacts.
 *
 * Landscape images (4:3, 3:2, 16:10, 16:9; ratio >= 1.25) fill naturally
 * without artificial side extensions.
 */

const CANVAS_W = 480;
const CANVAS_H = 270;

const resultCache = new Map();
const pendingCache = new Map();

export function classifyAspectMode(natWidth, natHeight) {
  if (!natWidth || !natHeight) return 'landscape-fit';
  const ratio = natWidth / natHeight;
  if (ratio > 1.94) return 'ultrawide';
  if (ratio >= 1.25) return 'landscape-fit';
  if (ratio >= 0.85) return 'square';
  return 'portrait';
}

/**
 * Checks whether a tall portrait photo has pure low-detail sky/pavement margins
 * at top & bottom. If both margins are clear, computes a gentle symmetrical
 * scale (capped at 1.12x) and offsetY so architectural details fill more of
 * the landscape frame without clipping roofs, logos, cars, or entrances.
 */
function computeSmartPortraitCrop(pixels, w, h) {
  const rowContrast = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let diffSum = 0;
    const off = y * w * 4;
    for (let x = 1; x < w; x++) {
      const i0 = off + (x - 1) * 4;
      const i1 = off + x * 4;
      diffSum +=
        Math.abs(pixels[i1] - pixels[i0]) +
        Math.abs(pixels[i1 + 1] - pixels[i0 + 1]) +
        Math.abs(pixels[i1 + 2] - pixels[i0 + 2]);
    }
    rowContrast[y] = diffSum / Math.max(1, w - 1);
  }

  // Uniform sky/asphalt typically has horizontal edge contrast < 7.5
  let cleanTopRows = 0;
  for (let y = 0; y < Math.floor(h * 0.25); y++) {
    if (rowContrast[y] > 7.5) break;
    cleanTopRows++;
  }
  let cleanBotRows = 0;
  for (let y = h - 1; y >= Math.floor(h * 0.78); y--) {
    if (rowContrast[y] > 9.5) break;
    cleanBotRows++;
  }

  // Symmetrical safe crop ONLY into clear uniform sky & pavement (max ~5% each, scale <= 1.11x)
  const safeTopFrac = Math.max(0, cleanTopRows / h - 0.08);
  const safeBotFrac = Math.max(0, cleanBotRows / h - 0.02);
  const symTrim = Math.min(0.05, safeTopFrac, safeBotFrac);
  if (symTrim < 0.015) {
    return { scale: 1, syFrac: 0, shFrac: 1 };
  }
  const shFrac = Math.max(0.9, 1 - symTrim * 2);
  return {
    scale: Number((1 / shFrac).toFixed(3)),
    syFrac: symTrim,
    shFrac,
  };
}

function trimmedEdgeProfile(pixels, imgW, imgH, xStart, xEnd) {
  const count = Math.max(1, xEnd - xStart);
  const rawR = new Float32Array(imgH);
  const rawG = new Float32Array(imgH);
  const rawB = new Float32Array(imgH);
  const lum = new Float32Array(count);
  const indices = new Uint16Array(count);

  for (let y = 0; y < imgH; y++) {
    const rowOff = y * imgW * 4;
    for (let i = 0; i < count; i++) {
      const idx = rowOff + (xStart + i) * 4;
      lum[i] = pixels[idx] * 0.299 + pixels[idx + 1] * 0.587 + pixels[idx + 2] * 0.114;
      indices[i] = i;
    }

    if (count >= 4) {
      for (let i = 1; i < count; i++) {
        const keyIdx = indices[i];
        const keyLum = lum[keyIdx];
        let j = i - 1;
        while (j >= 0 && lum[indices[j]] > keyLum) {
          indices[j + 1] = indices[j];
          j--;
        }
        indices[j + 1] = keyIdx;
      }
      const trim = Math.floor(count * 0.2);
      const lo = trim;
      const hi = Math.max(lo + 1, count - trim);
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let k = lo; k < hi; k++) {
        const idx = rowOff + (xStart + indices[k]) * 4;
        sr += pixels[idx];
        sg += pixels[idx + 1];
        sb += pixels[idx + 2];
      }
      const n = hi - lo;
      rawR[y] = sr / n;
      rawG[y] = sg / n;
      rawB[y] = sb / n;
    } else {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let i = 0; i < count; i++) {
        const idx = rowOff + (xStart + i) * 4;
        sr += pixels[idx];
        sg += pixels[idx + 1];
        sb += pixels[idx + 2];
      }
      rawR[y] = sr / count;
      rawG[y] = sg / count;
      rawB[y] = sb / count;
    }
  }

  return { rawR, rawG, rawB };
}

function boxSmooth1D(src, len, radius) {
  const out = new Float32Array(len);
  const pref = new Float32Array(len + 1);
  for (let i = 0; i < len; i++) {
    pref[i + 1] = pref[i] + src[i];
  }
  for (let i = 0; i < len; i++) {
    const lo = Math.max(0, i - radius);
    const hi = Math.min(len - 1, i + radius);
    out[i] = (pref[hi + 1] - pref[lo]) / (hi - lo + 1);
  }
  return out;
}

function buildMultiScaleProfile({ rawR, rawG, rawB }, len, radii) {
  return radii.map((rad) => ({
    r: boxSmooth1D(boxSmooth1D(rawR, len, rad), len, Math.max(1, Math.round(rad * 0.7))),
    g: boxSmooth1D(boxSmooth1D(rawG, len, rad), len, Math.max(1, Math.round(rad * 0.7))),
    b: boxSmooth1D(boxSmooth1D(rawB, len, rad), len, Math.max(1, Math.round(rad * 0.7))),
  }));
}

function sampleMultiScale(scales, idx, normDist) {
  const pos = Math.max(0, Math.min(1, normDist)) * (scales.length - 1);
  const i0 = Math.floor(pos);
  const i1 = Math.min(scales.length - 1, i0 + 1);
  const frac = pos - i0;
  const s0 = scales[i0];
  const s1 = scales[i1];
  return [
    s0.r[idx] * (1 - frac) + s1.r[idx] * frac,
    s0.g[idx] * (1 - frac) + s1.g[idx] * frac,
    s0.b[idx] * (1 - frac) + s1.b[idx] * frac,
  ];
}

function trimmedHorizontalBand(pixels, imgW, yStart, yEnd) {
  const count = Math.max(1, yEnd - yStart);
  const rawR = new Float32Array(imgW);
  const rawG = new Float32Array(imgW);
  const rawB = new Float32Array(imgW);

  for (let x = 0; x < imgW; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (let y = yStart; y < yEnd; y++) {
      const idx = (y * imgW + x) * 4;
      sr += pixels[idx];
      sg += pixels[idx + 1];
      sb += pixels[idx + 2];
    }
    rawR[x] = sr / count;
    rawG[x] = sg / count;
    rawB[x] = sb / count;
  }
  return { rawR, rawG, rawB };
}

async function decodeSourceBitmap(src) {
  const isDataOrSameOrigin =
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/') ||
    (typeof window !== 'undefined' && src.startsWith(window.location.origin));

  if (!isDataOrSameOrigin && typeof fetch === 'function' && typeof createImageBitmap === 'function') {
    const res = await fetch(src, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    return createImageBitmap(blob);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!isDataOrSameOrigin) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load error'));
    img.src = src;
  });
}

function renderSideExtendedCanvas(source, natW, natH, mode) {
  const natRatio = natW / natH;
  if (mode === 'landscape-fit') {
    return { mode, natW, natH, natRatio, cropScale: 1, cropShiftPct: 0, backdropUrl: null };
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = CANVAS_W;
  outCanvas.height = CANVAS_H;
  const ctx = outCanvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) return { mode, natW, natH, natRatio, cropScale: 1, cropShiftPct: 0, backdropUrl: null };

  if (mode === 'ultrawide') {
    const fgH = Math.max(24, Math.round(CANVAS_W / natRatio));
    const fgY = Math.round((CANVAS_H - fgH) / 2);

    const tmp = document.createElement('canvas');
    tmp.width = CANVAS_W;
    tmp.height = fgH;
    const tCtx = tmp.getContext('2d', { willReadFrequently: true });
    tCtx.drawImage(source, 0, 0, CANVAS_W, fgH);
    const imgData = tCtx.getImageData(0, 0, CANVAS_W, fgH).data;

    const bandH = Math.min(fgH, Math.max(4, Math.round(fgH * 0.08)));
    const topRaw = trimmedHorizontalBand(imgData, CANVAS_W, 0, bandH);
    const botRaw = trimmedHorizontalBand(imgData, CANVAS_W, Math.max(0, fgH - bandH), fgH);
    const topScales = buildMultiScaleProfile(topRaw, CANVAS_W, [4, 18, 48]);
    const botScales = buildMultiScaleProfile(botRaw, CANVAS_W, [4, 18, 48]);

    const imgOut = ctx.createImageData(CANVAS_W, CANVAS_H);
    const dst = imgOut.data;
    const botSpan = Math.max(1, CANVAS_H - (fgY + fgH));

    for (let y = 0; y < CANVAS_H; y++) {
      for (let x = 0; x < CANVAS_W; x++) {
        let rgb;
        if (y < fgY) {
          const d = fgY > 0 ? (fgY - y) / fgY : 0;
          rgb = sampleMultiScale(topScales, x, Math.sqrt(d));
        } else if (y >= fgY + fgH) {
          const d = (y - (fgY + fgH)) / botSpan;
          rgb = sampleMultiScale(botScales, x, Math.sqrt(d));
        } else {
          const t = (y - fgY) / Math.max(1, fgH);
          const r0 = sampleMultiScale(topScales, x, 0.25);
          const r1 = sampleMultiScale(botScales, x, 0.25);
          rgb = [
            r0[0] * (1 - t) + r1[0] * t,
            r0[1] * (1 - t) + r1[1] * t,
            r0[2] * (1 - t) + r1[2] * t,
          ];
        }
        const di = (y * CANVAS_W + x) * 4;
        dst[di] = rgb[0];
        dst[di + 1] = rgb[1];
        dst[di + 2] = rgb[2];
        dst[di + 3] = 255;
      }
    }
    ctx.putImageData(imgOut, 0, 0);
    return { mode, natW, natH, natRatio, cropScale: 1, cropShiftPct: 0, backdropUrl: outCanvas.toDataURL('image/webp', 0.86) };
  }

  // Portrait (< 0.85) or Square (0.85 .. 1.25) inside 16:9
  // First analyze outer strips ONLY (outer 5.5%, never reaching 18% inward to dark central structures!)
  const probeW = Math.max(24, Math.min(CANVAS_W, Math.round(CANVAS_H * natRatio)));
  const probe = document.createElement('canvas');
  probe.width = probeW;
  probe.height = CANVAS_H;
  const pCtx = probe.getContext('2d', { willReadFrequently: true });
  pCtx.drawImage(source, 0, 0, probeW, CANVAS_H);
  const probeData = pCtx.getImageData(0, 0, probeW, CANVAS_H).data;

  const smartCrop = mode === 'portrait'
    ? computeSmartPortraitCrop(probeData, probeW, CANVAS_H)
    : { scale: 1, syFrac: 0, shFrac: 1 };

  const fgW = Math.max(24, Math.min(CANVAS_W, Math.round(CANVAS_H * natRatio * smartCrop.scale)));
  const fgX = Math.round((CANVAS_W - fgW) / 2);

  // Extract aligned cropped band matching what the visible foreground displays
  const alignedCanvas = document.createElement('canvas');
  alignedCanvas.width = fgW;
  alignedCanvas.height = CANVAS_H;
  const aCtx = alignedCanvas.getContext('2d', { willReadFrequently: true });
  const srcY = Math.round(natH * smartCrop.syFrac);
  const srcH = Math.max(16, Math.round(natH * smartCrop.shFrac));
  aCtx.drawImage(source, 0, srcY, natW, srcH, 0, 0, fgW, CANVAS_H);
  const imgData = aCtx.getImageData(0, 0, fgW, CANVAS_H).data;

  // Sample outer 1.5% seam + outer 5.5% context (staying cleanly in the side surroundings)
  const seamStripW = Math.max(2, Math.round(fgW * 0.02));
  const ctxStripW = Math.max(3, Math.round(fgW * 0.055));
  const leftInset = Math.min(fgW - 2, Math.max(1, Math.round(fgW * 0.006)));
  const rightInset = Math.min(fgW - 2, Math.max(1, Math.round(fgW * 0.006)));

  const leftNear = trimmedEdgeProfile(imgData, fgW, CANVAS_H, leftInset, Math.min(fgW, leftInset + seamStripW));
  const leftCtx = trimmedEdgeProfile(imgData, fgW, CANVAS_H, leftInset, Math.min(fgW, leftInset + ctxStripW));

  const rightNear = trimmedEdgeProfile(
    imgData,
    fgW,
    CANVAS_H,
    Math.max(0, fgW - rightInset - seamStripW),
    Math.max(1, fgW - rightInset)
  );
  const rightCtx = trimmedEdgeProfile(
    imgData,
    fgW,
    CANVAS_H,
    Math.max(0, fgW - rightInset - ctxStripW),
    Math.max(1, fgW - rightInset)
  );

  // Build progressive vertical softness scales from clean seam out to smooth horizon glow
  const leftScales = [
    ...buildMultiScaleProfile(leftNear, CANVAS_H, [3]),
    ...buildMultiScaleProfile(leftCtx, CANVAS_H, [10, 26, 56]),
  ];
  const rightScales = [
    ...buildMultiScaleProfile(rightNear, CANVAS_H, [3]),
    ...buildMultiScaleProfile(rightCtx, CANVAS_H, [10, 26, 56]),
  ];

  const centerAvgR = new Float32Array(CANVAS_H);
  const centerAvgG = new Float32Array(CANVAS_H);
  const centerAvgB = new Float32Array(CANVAS_H);
  for (let y = 0; y < CANVAS_H; y++) {
    centerAvgR[y] = (leftScales[3].r[y] + rightScales[3].r[y]) * 0.5;
    centerAvgG[y] = (leftScales[3].g[y] + rightScales[3].g[y]) * 0.5;
    centerAvgB[y] = (leftScales[3].b[y] + rightScales[3].b[y]) * 0.5;
  }

  const outImg = ctx.createImageData(CANVAS_W, CANVAS_H);
  const dst = outImg.data;
  const rightSpan = Math.max(1, CANVAS_W - (fgX + fgW));

  for (let y = 0; y < CANVAS_H; y++) {
    const rowOff = y * CANVAS_W * 4;
    for (let x = 0; x < CANVAS_W; x++) {
      let r;
      let g;
      let b;

      if (x < fgX) {
        const d = fgX > 0 ? (fgX - x) / fgX : 0;
        const ease = Math.pow(d, 0.52);
        const rgb = sampleMultiScale(leftScales, y, ease);
        const harm = 0.22 * ease;
        const dim = 1 - 0.04 * d * d;
        r = (rgb[0] * (1 - harm) + centerAvgR[y] * harm) * dim;
        g = (rgb[1] * (1 - harm) + centerAvgG[y] * harm) * dim;
        b = (rgb[2] * (1 - harm) + centerAvgB[y] * harm) * dim;
      } else if (x >= fgX + fgW) {
        const d = (x - (fgX + fgW)) / rightSpan;
        const ease = Math.pow(d, 0.52);
        const rgb = sampleMultiScale(rightScales, y, ease);
        const harm = 0.22 * ease;
        const dim = 1 - 0.04 * d * d;
        r = (rgb[0] * (1 - harm) + centerAvgR[y] * harm) * dim;
        g = (rgb[1] * (1 - harm) + centerAvgG[y] * harm) * dim;
        b = (rgb[2] * (1 - harm) + centerAvgB[y] * harm) * dim;
      } else {
        const t = fgW > 1 ? (x - fgX) / (fgW - 1) : 0.5;
        const lr = leftScales[0];
        const rr = rightScales[0];
        r = lr.r[y] * (1 - t) + rr.r[y] * t;
        g = lr.g[y] * (1 - t) + rr.g[y] * t;
        b = lr.b[y] * (1 - t) + rr.b[y] * t;
      }

      const di = rowOff + x * 4;
      dst[di] = r;
      dst[di + 1] = g;
      dst[di + 2] = b;
      dst[di + 3] = 255;
    }
  }
  ctx.putImageData(outImg, 0, 0);

  // Percentage vertical center shift if top & bottom trim were asymmetrical (<= 2%)
  const centerOffsetFrac = smartCrop.syFrac - (1 - smartCrop.syFrac - smartCrop.shFrac);
  const cropShiftPct = Math.round(centerOffsetFrac * -50);

  return {
    mode,
    natW,
    natH,
    natRatio,
    cropScale: smartCrop.scale,
    cropShiftPct,
    backdropUrl: outCanvas.toDataURL('image/webp', 0.88),
  };
}

export async function analyzeAndExtendProjectImage(src) {
  if (!src) return { mode: 'landscape-fit', cropScale: 1, cropShiftPct: 0, backdropUrl: null };
  if (resultCache.has(src)) return resultCache.get(src);
  if (pendingCache.has(src)) return pendingCache.get(src);

  const job = (async () => {
    try {
      const source = await decodeSourceBitmap(src);
      const natW = source.naturalWidth || source.width || 0;
      const natH = source.naturalHeight || source.height || 0;
      const mode = classifyAspectMode(natW, natH);
      const result = renderSideExtendedCanvas(source, natW, natH, mode);
      if (typeof source.close === 'function') source.close();
      resultCache.set(src, result);
      return result;
    } catch {
      return { mode: 'css-fallback', cropScale: 1, cropShiftPct: 0, backdropUrl: null };
    } finally {
      pendingCache.delete(src);
    }
  })();

  pendingCache.set(src, job);
  return job;
}
