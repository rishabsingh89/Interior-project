import { useEffect, useState } from 'react';

/**
 * Uncropped Architectural Project Image Renderer
 *
 * Displays the entire uploaded photograph cleanly (`object-fit: contain`)
 * with zero cropping, zero distortion, and zero side blur, reporting its
 * natural aspect ratio so the showcase container adapts smoothly to fill
 * landscape images (4:3, 3:2, 16:9) edge-to-edge without black bars.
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

  useEffect(() => {
    setResolvedSrc(src || '');
  }, [src]);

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
