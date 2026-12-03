// =====================================================
// EFIVE STUDIO — serviceImagesStore.js
// Core Services (Architecture, Interior, Vastu) Images & Cloud Sync
// =====================================================

import { getStoredAdminPassword, uploadProjectFile } from './latestProjectsStore.js';

const SERVICE_IMAGES_CACHE_KEY = 'efive_service_images_cache_v1';

export const DEFAULT_SERVICE_IMAGES = {
  architecture: '/services/architecture-design.webp',
  interiors: '/services/interior-design.webp',
  vastu: '/services/vastu-design.webp',
};

function mergeServiceImages(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    architecture: obj.architecture || DEFAULT_SERVICE_IMAGES.architecture,
    interiors: obj.interiors || DEFAULT_SERVICE_IMAGES.interiors,
    vastu: obj.vastu || DEFAULT_SERVICE_IMAGES.vastu,
  };
}

export function readServiceImagesCacheSync() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SERVICE_IMAGES_CACHE_KEY);
    if (!raw) return null;
    return mergeServiceImages(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeServiceImagesCache(imagesMap) {
  try {
    window.localStorage.setItem(SERVICE_IMAGES_CACHE_KEY, JSON.stringify(mergeServiceImages(imagesMap)));
  } catch {
    // ignore storage quota issues
  }
}

export async function loadServiceImages() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return DEFAULT_SERVICE_IMAGES;
  }

  try {
    const res = await fetch(`/api/service-images?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.initialized && data?.images) {
        const merged = mergeServiceImages(data.images);
        writeServiceImagesCache(merged);
        return merged;
      }
    }
  } catch {
    // Fall back cleanly to static manifest or defaults
  }

  try {
    const staticRes = await fetch('/service-images.json');
    if (staticRes.ok) {
      const staticData = await staticRes.json();
      const merged = mergeServiceImages(staticData);
      writeServiceImagesCache(merged);
      return merged;
    }
  } catch {
    // Fall back cleanly to defaults
  }

  return readServiceImagesCacheSync() || DEFAULT_SERVICE_IMAGES;
}

export async function saveServiceImages(imagesMap, passwordOverride) {
  const adminPassword = passwordOverride || getStoredAdminPassword();
  const next = mergeServiceImages(imagesMap);
  const prepared = { ...next };

  for (const key of ['architecture', 'interiors', 'vastu']) {
    const value = prepared[key];
    if (value && value.startsWith('data:')) {
      prepared[key] = await uploadProjectFile({
        fileOrDataUrl: value,
        id: `service-${key}-${Date.now()}`,
        password: adminPassword,
        fileName: `service-${key}.webp`,
      });
    }
  }

  const res = await fetch('/api/service-images', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': adminPassword,
    },
    body: JSON.stringify({ images: prepared }),
  });

  if (res.status === 401) {
    throw new Error('ADMIN_UNAUTHORIZED');
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(errBody?.error || 'Failed to save Core Services images to cloud.');
  }

  const data = await res.json();
  const saved = mergeServiceImages(data?.images || prepared);
  writeServiceImagesCache(saved);
  return {
    images: saved,
    cloudConfigured: Boolean(data?.cloudConfigured),
  };
}
