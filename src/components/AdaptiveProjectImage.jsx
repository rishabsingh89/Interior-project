import { useEffect, useState } from 'react';
import {
  analyzeAndExtendProjectImage,
  classifyAspectMode,
} from '../utils/adaptiveProjectMedia';

/**
 * Adaptive 16:9 Architectural Image Presentation
 *
 * - Landscape (16:9 / 16:10): Fills naturally with minimal/no crop.
 * - Portrait / Square / Compact 4:3: Keeps the foreground building 100% sharp,
 *   uncropped, and undistorted, while filling left/right areas using a subtle
 *   horizon-matched scene extension + soft seam blending (no black bars, no
 *   mirrored duplicate buildings, no heavy blur soup).
 * - Ultra-Wide (> 1.94 ratio): Keeps full elevation uncropped with horizon-matched
 *   sky/ground top-and-bottom extension.
 */
export default function AdaptiveProjectImage({
  src,
  alt = '',
  className = '',
  variant = 'stage',
  decoding = 'async',
  loading,
  onError,
}) {
  const [resolvedSrc, setResolvedSrc] = useState(src || '');
  const [mediaInfo, setMediaInfo] = useState({
    mode: 'pending',
    cropScale: 1,
    cropShiftPct: 0,
    backdropUrl: null,
  });

  useEffect(() => {
    setResolvedSrc(src || '');
  }, [src]);

  useEffect(() => {
    let cancelled = false;
    if (!resolvedSrc) {
      setMediaInfo({ mode: 'landscape-fit', cropScale: 1, cropShiftPct: 0, backdropUrl: null });
      return undefined;
    }

    analyzeAndExtendProjectImage(resolvedSrc).then((info) => {
      if (!cancelled && info) {
        setMediaInfo(info);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [resolvedSrc]);

  const handleImgLoad = (e) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight && mediaInfo.mode === 'pending') {
      setMediaInfo((prev) => ({
        ...prev,
        mode: classifyAspectMode(img.naturalWidth, img.naturalHeight),
      }));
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

  const needsExtension =
    mediaInfo.mode === 'portrait' ||
    mediaInfo.mode === 'square' ||
    mediaInfo.mode === 'ultrawide' ||
    mediaInfo.mode === 'css-fallback';

  const modeClass = `is-mode-${mediaInfo.mode}`;
  const fgStyle =
    mediaInfo.cropScale && mediaInfo.cropScale > 1.005
      ? {
          height: `${(mediaInfo.cropScale * 100).toFixed(2)}%`,
          maxHeight: 'none',
        }
      : undefined;

  return (
    <div
      className={`adaptive-media adaptive-media--${variant} ${modeClass}`}
      data-aspect-mode={mediaInfo.mode}
    >
      {/* Ambient horizon-matched extension layer (never affects foreground sharpness) */}
      {needsExtension && (
        mediaInfo.backdropUrl ? (
          <img
            src={mediaInfo.backdropUrl}
            alt=""
            aria-hidden="true"
            className="adaptive-media-bg adaptive-media-bg--extended"
            decoding="async"
          />
        ) : (
          <img
            src={resolvedSrc}
            alt=""
            aria-hidden="true"
            className="adaptive-media-bg adaptive-media-bg--fallback"
            decoding="async"
          />
        )
      )}

      {/* Primary Foreground Architectural Image */}
      <img
        src={resolvedSrc}
        alt={alt}
        className={`adaptive-media-fg ${className}`.trim()}
        style={fgStyle}
        decoding={decoding}
        loading={loading}
        onLoad={handleImgLoad}
        onError={handleImgError}
      />
    </div>
  );
}
