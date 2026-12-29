// =====================================================
// EFIVE STUDIO — serviceImagesStore.js
// Core Services (Architecture, Interior, Vastu) Images & Cloud Sync
// =====================================================

import { getStoredAdminPassword, uploadProjectFile } from './latestProjectsStore.js';

const SERVICE_IMAGES_CACHE_KEY = 'efive_service_images_cache_v1';
let inflightServicePromise = null;
let cachedServiceResult = null;
let cachedServiceAt = 0;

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

export async function loadServiceImages(onFastReady) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return DEFAULT_SERVICE_IMAGES;
  }

  if (cachedServiceResult && Date.now() - cachedServiceAt < 30000) {
    if (typeof onFastReady === 'function') onFastReady(cachedServiceResult);
    return cachedServiceResult;
  }

  if (inflightServicePromise) {
    return inflightServicePromise;
  }

  inflightServicePromise = (async () => {
    const staticPromise = fetch('/service-images.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((staticData) => {
        if (!staticData) return null;
        const merged = mergeServiceImages(staticData);
        if (typeof onFastReady === 'function') onFastReady(merged);
        return merged;
      })
      .catch(() => null);

    const cloudPromise = fetch('/api/service-images')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => (data?.initialized && data?.images ? mergeServiceImages(data.images) : null))
      .catch(() => null);

    const [cloud, published] = await Promise.all([cloudPromise, staticPromise]);
    const chosen = cloud || published || readServiceImagesCacheSync() || DEFAULT_SERVICE_IMAGES;
    writeServiceImagesCache(chosen);
    cachedServiceResult = chosen;
    cachedServiceAt = Date.now();
    return chosen;
  })().finally(() => {
    inflightServicePromise = null;
  });

  return inflightServicePromise;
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
