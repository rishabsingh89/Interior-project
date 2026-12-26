import { useEffect, useRef, useState } from 'react';

/**
 * Computes responsive `.ps-hero-stage` dimensions matching the uploaded image's
 * natural aspect ratio so ANY uploaded image (portrait, square, 4:3, 16:9, wide)
 * fills the container edge-to-edge without cropping, blur, or empty sidebars.
 */
export function getAdaptiveStageStyle(natRatio) {
  if (!natRatio || !Number.isFinite(natRatio) || natRatio <= 0) {
    return { aspectRatio: '4 / 3', width: '100%' };
  }
  const clamped = Math.max(0.42, Math.min(2.6, natRatio));
  if (clamped >= 1.15) {
    return {
      aspectRatio: String(Number(clamped.toFixed(4))),
      width: '100%',
    };
  }
  // Portrait & Square: scale width dynamically from comfortable max height so
  // the container hugs all 4 edges cleanly with 0px black bars and 0px crop.
  return {
    aspectRatio: String(Number(clamped.toFixed(4))),
    width: `min(100%, calc(min(640px, 68vh) * ${clamped.toFixed(4)}))`,
    marginInline: 'auto',
  };
}

/**
 * Uncropped Architectural Project Image Renderer
 *
 * Displays 100% of the uploaded photograph cleanly (`object-fit: contain`)
 * with zero cropping, zero distortion, and zero side blur.
 */
export default function AdaptiveProjectImage({
  src,
  alt = '',
  className = '',
  decoding = 'async',
  loading,
  onNaturalAspect,
  onError,
}) {
  const [resolvedSrc, setResolvedSrc] = useState(src || '');
  const imgRef = useRef(null);

  useEffect(() => {
    setResolvedSrc(src || '');
  }, [src]);

  useEffect(() => {
    const el = imgRef.current;
    if (
      el &&
      el.complete &&
      el.naturalWidth > 0 &&
      el.naturalHeight > 0 &&
      typeof onNaturalAspect === 'function'
    ) {
      onNaturalAspect(el.naturalWidth / el.naturalHeight);
    }
  }, [resolvedSrc, onNaturalAspect]);

  const handleImgLoad = (e) => {
    const img = e.currentTarget;
    if (typeof onNaturalAspect === 'function' && img.naturalWidth && img.naturalHeight) {
      onNaturalAspect(img.naturalWidth / img.naturalHeight);
    }
  };

  const handleImgError = (e) => {
    if (typeof onError === 'function') {
      onError(e);
      if (e.currentTarget?.src && e.currentTarget.src !== resolvedSrc) {
        setResolvedSrc(e.currentTarget.src);
      }
    }
  };

  return (
    <img
      ref={imgRef}
      src={resolvedSrc}
      alt={alt}
      className={`ps-uncropped-img ${className}`.trim()}
      decoding={decoding}
      loading={loading}
      onLoad={handleImgLoad}
      onError={handleImgError}
    />
  );
}
