import { useEffect, useState } from 'react';
import { analyzeArchitecturalFocalPoint } from '../utils/adaptiveProjectMedia';

/**
 * Full-bleed Architectural Project Image Renderer
 *
 * Fills 100% of the gallery/thumbnail container edge-to-edge (`object-fit: cover`)
 * with zero left/right blur and zero empty bars, automatically biasing vertical
 * `object-position` onto the primary architectural facade and signage for portrait photos.
 */
export default function AdaptiveProjectImage({
  src,
  alt = '',
  className = '',
  decoding = 'async',
  loading,
  onError,
}) {
  const [resolvedSrc, setResolvedSrc] = useState(src || '');
  const [focalY, setFocalY] = useState(32);

  useEffect(() => {
    setResolvedSrc(src || '');
  }, [src]);

  useEffect(() => {
    let cancelled = false;
    if (!resolvedSrc) {
      setFocalY(50);
      return undefined;
    }

    analyzeArchitecturalFocalPoint(resolvedSrc).then((info) => {
      if (!cancelled && typeof info?.focalY === 'number') {
        setFocalY(info.focalY);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [resolvedSrc]);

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
      className={`ps-fullbleed-img ${className}`.trim()}
      style={{ objectPosition: `center ${focalY}%` }}
      decoding={decoding}
      loading={loading}
      onError={handleImgError}
    />
  );
}
