/**
 * Computes an architectural focal point (`object-position: 50% <Y>%`) for portrait
 * images so full-bleed (`object-fit: cover`) framing anchors cleanly to the upper
 * roofline, facade branding, and entrance while trimming empty road/floor below.
 */

const focalCache = new Map();
const pendingCache = new Map();

function computeVerticalSubjectCenterPct(pixels, w, h) {
  const rowScore = new Float32Array(h);
  let totalScore = 0;

  for (let y = 0; y < h; y++) {
    let diff = 0;
    const off = y * w * 4;
    for (let x = 1; x < w; x++) {
      const i0 = off + (x - 1) * 4;
      const i1 = off + x * 4;
      diff +=
        Math.abs(pixels[i1] - pixels[i0]) +
        Math.abs(pixels[i1 + 1] - pixels[i0 + 1]) +
        Math.abs(pixels[i1 + 2] - pixels[i0 + 2]);
    }
    rowScore[y] = diff / Math.max(1, w - 1);
    totalScore += rowScore[y];
  }

  if (totalScore <= 1e-3) return 32;

  // Locate where architectural massing begins below pure clear sky
  let roofRowFrac = 0;
  for (let y = 0; y < Math.floor(h * 0.4); y++) {
    if (rowScore[y] > 10.5) {
      roofRowFrac = y / h;
      break;
    }
  }

  // Weight upper-mid architectural zone (roof through storefront) strongly over ground/road
  let weightedY = 0;
  let weightSum = 0;
  for (let y = 0; y < h; y++) {
    const frac = y / Math.max(1, h - 1);
    const regionWeight = frac > 0.68 ? 0.12 : frac < roofRowFrac ? 0.15 : 1.0;
    const wScore = Math.max(0, rowScore[y] - 6) * regionWeight;
    weightedY += frac * wScore;
    weightSum += wScore;
  }

  const centroidFrac = weightSum > 1e-3 ? weightedY / weightSum : 0.35;
  // Tie focal Y closely to roofRowFrac so signage / facade crests aren't cropped
  // For 9:16 inside 4:3, CSS `object-position: center Y%` maps 0% -> top frame, 50% -> mid-crop, 100% -> bottom frame
  // Roof at 25% -> ideal Y ~ 44%; roof near top (2%..10%) -> ideal Y ~ 14%..24%
  const roofAnchoredPct = roofRowFrac <= 0.12
    ? 14 + roofRowFrac * 80
    : Math.min(46, Math.round(centroidFrac * 88));

  return Math.max(12, Math.min(46, Math.round(roofAnchoredPct)));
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

export async function analyzeArchitecturalFocalPoint(src) {
  if (!src) return { focalY: 50 };
  if (focalCache.has(src)) return focalCache.get(src);
  if (pendingCache.has(src)) return pendingCache.get(src);

  const job = (async () => {
    try {
      const source = await decodeSourceBitmap(src);
      const natW = source.naturalWidth || source.width || 0;
      const natH = source.naturalHeight || source.height || 0;
      const ratio = natW && natH ? natW / natH : 1.33;

      let focalY = 50;
      if (ratio < 1.05 && natW > 0 && natH > 0) {
        const probeW = 96;
        const probeH = Math.max(48, Math.round(probeW / ratio));
        const c = document.createElement('canvas');
        c.width = probeW;
        c.height = probeH;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(source, 0, 0, probeW, probeH);
          const data = ctx.getImageData(0, 0, probeW, probeH).data;
          focalY = computeVerticalSubjectCenterPct(data, probeW, probeH);
        } else {
          focalY = 30;
        }
      }

      if (typeof source.close === 'function') source.close();
      const res = { focalY };
      focalCache.set(src, res);
      return res;
    } catch {
      return { focalY: 32 };
    } finally {
      pendingCache.delete(src);
    }
  })();

  pendingCache.set(src, job);
  return job;
}
