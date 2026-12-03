import { useState, useEffect, useRef } from 'react';
import { SERVICES } from '../data/studioData';
import { DEFAULT_SERVICE_IMAGES } from '../data/serviceImagesStore';
import {
  getStoredAdminPassword,
  readImageFileExact,
  uploadProjectFile,
} from '../data/latestProjectsStore';

async function compressServicePhoto(file) {
  if (!file || !String(file.type || '').startsWith('image/') || file.size <= 180 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxW = 1200;
    const maxH = 850;
    const ratio = Math.min(maxW / bitmap.width, maxH / bitmap.height, 1);
    const targetW = Math.max(1, Math.round(bitmap.width * ratio));
    const targetH = Math.max(1, Math.round(bitmap.height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close?.();

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
    if (blob && blob.size > 0 && blob.size < file.size) {
      const baseName = String(file.name || 'service').replace(/\.[^.]+$/, '');
      return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
    }
  } catch {
    // Fallback cleanly to original file
  }
  return file;
}

export default function ServiceImagesManager({
  serviceImages = DEFAULT_SERVICE_IMAGES,
  passwordFallback = '',
  onSaveServiceImages,
  onViewServicesSection,
  onAuthError,
}) {
  const [draftMap, setDraftMap] = useState(() => ({
    architecture: serviceImages?.architecture || DEFAULT_SERVICE_IMAGES.architecture,
    interiors: serviceImages?.interiors || DEFAULT_SERVICE_IMAGES.interiors,
    vastu: serviceImages?.vastu || DEFAULT_SERVICE_IMAGES.vastu,
  }));
  const [busyKey, setBusyKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const rawFileMap = useRef({});
  const inputRefs = useRef({});

  useEffect(() => {
    setDraftMap({
      architecture: serviceImages?.architecture || DEFAULT_SERVICE_IMAGES.architecture,
      interiors: serviceImages?.interiors || DEFAULT_SERVICE_IMAGES.interiors,
      vastu: serviceImages?.vastu || DEFAULT_SERVICE_IMAGES.vastu,
    });
  }, [serviceImages]);

  const handlePickFile = async (serviceId, file) => {
    if (!file || !String(file.type || '').startsWith('image/')) {
      setStatusMessage('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    setBusyKey(serviceId);
    setStatusMessage(`Optimizing photo for ${serviceId}...`);
    try {
      const optimized = await compressServicePhoto(file);
      const dataUrl = await readImageFileExact(optimized);
      rawFileMap.current[serviceId] = optimized;
      setDraftMap((prev) => ({ ...prev, [serviceId]: dataUrl }));
      setStatusMessage('Photo ready — click "Save & Publish Core Services Images" to go live.');
    } catch {
      setStatusMessage('Could not read the selected image. Please try another photo.');
    } finally {
      setBusyKey('');
    }
  };

  const handleResetDefault = (serviceId) => {
    delete rawFileMap.current[serviceId];
    setDraftMap((prev) => ({
      ...prev,
      [serviceId]: DEFAULT_SERVICE_IMAGES[serviceId],
    }));
    setStatusMessage('Reset to default photo — click "Save & Publish Core Services Images" to apply.');
  };

  const handlePublishAll = async (e) => {
    e.preventDefault();
    const activePassword = getStoredAdminPassword() || passwordFallback;
    setIsSaving(true);
    try {
      const nextPayload = { ...draftMap };
      for (const svc of SERVICES) {
        const key = svc.id;
        const val = nextPayload[key];
        if (val && val.startsWith('data:')) {
          const rawFile = rawFileMap.current[key];
          setStatusMessage(`Uploading ${svc.title} photo to Vercel Cloud...`);
          nextPayload[key] = await uploadProjectFile({
            fileOrDataUrl: rawFile || val,
            id: `service-${key}-${Date.now()}`,
            password: activePassword,
            fileName: rawFile?.name || `service-${key}.webp`,
          });
        }
      }

      setStatusMessage('Publishing Core Services images to live website...');
      await onSaveServiceImages(nextPayload, activePassword);
      rawFileMap.current = {};
      setStatusMessage('All 3 Core Services photos updated and published live on Vercel.');
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError?.();
      } else {
        setStatusMessage(err?.message || 'Failed to update Core Services images. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="admin-upload-panel" onSubmit={handlePublishAll}>
      <div className="admin-draft-header" style={{ marginBottom: '1rem' }}>
        <div>
          <h4>Core Services Cover Images (3 Cards)</h4>
          <p>
            Update the realistic photos for <strong>Architecture Design</strong>,{' '}
            <strong>Interior Design</strong>, and <strong>Vastu Design</strong> directly from your device.
          </p>
        </div>
        <button type="submit" className="btn btn-gold" disabled={isSaving || Boolean(busyKey)}>
          <i className={`fa ${isSaving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`} />{' '}
          {isSaving ? 'Publishing...' : 'Save & Publish Core Services Images'}
        </button>
      </div>

      <div className="admin-services-grid">
        {SERVICES.map((svc) => {
          const currentUrl = draftMap[svc.id] || DEFAULT_SERVICE_IMAGES[svc.id];
          const isBusy = busyKey === svc.id;
          return (
            <div
              key={svc.id}
              className="admin-service-card"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) handlePickFile(svc.id, dropped);
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData?.files?.[0];
                if (pasted) {
                  e.preventDefault();
                  handlePickFile(svc.id, pasted);
                }
              }}
            >
              <div className="admin-service-media">
                <img src={currentUrl} alt={svc.title} />
                <span className="admin-draft-sub-badge">
                  {svc.num} · {svc.tag}
                </span>
              </div>

              <div className="admin-service-body">
                <strong>{svc.title}</strong>
                <p>Recommended: crisp horizontal architectural render or real photograph (auto-compressed WebP).</p>

                <input
                  ref={(el) => {
                    inputRefs.current[svc.id] = el;
                  }}
                  type="file"
                  accept="image/*"
                  className="team-file-input"
                  aria-label={`Upload photo for ${svc.title}`}
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    if (picked) handlePickFile(svc.id, picked);
                    e.target.value = '';
                  }}
                />

                <div className="admin-service-actions">
                  <button
                    type="button"
                    className="admin-browse-pill"
                    disabled={isBusy || isSaving}
                    onClick={() => inputRefs.current[svc.id]?.click()}
                  >
                    <i className={`fa ${isBusy ? 'fa-spinner fa-spin' : 'fa-upload'}`} />{' '}
                    {isBusy ? 'Optimizing...' : 'Change Image'}
                  </button>
                  <button
                    type="button"
                    className="admin-tool-btn"
                    disabled={isBusy || isSaving}
                    onClick={() => handleResetDefault(svc.id)}
                  >
                    Reset Default
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {statusMessage && (
        <div className="admin-status-banner" style={{ marginTop: '1.2rem' }}>
          <i className="fa fa-check-circle" />
          <span>{statusMessage}</span>
          {onViewServicesSection && (
            <button type="button" onClick={onViewServicesSection}>
              View Core Services →
            </button>
          )}
        </div>
      )}
    </form>
  );
}
