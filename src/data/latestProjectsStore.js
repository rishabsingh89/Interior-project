// =====================================================
// EFIVE STUDIO — latestProjectsStore.js
// IndexedDB Persistence, Published JSON Sync, Deduplication & Admin Auth
// =====================================================

export const ADMIN_EMAIL = 'abhimanyu@efivestudio.in';
export const ADMIN_PASSWORD = 'AbhimanyuE5';
export const ADMIN_SESSION_KEY = 'efive_admin_verified_v2';

const DB_NAME = 'efive_latest_projects_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects_store';
const STORE_KEY = 'latest_projects_list';
const LOCAL_OVERRIDE_KEY = 'efive_latest_projects_override_v1';

export const DEFAULT_LATEST_PROJECTS = [];

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open database'));
  });
}

function getImageSignature(src) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const size = 16;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        const rgb = new Uint8Array(size * size * 3);
        for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
          rgb[j] = data[i];
          rgb[j + 1] = data[i + 1];
          rgb[j + 2] = data[i + 2];
        }
        const ratio = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
        resolve({ rgb, ratio });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function signaturesMatch(a, b, madThreshold = 4.0) {
  if (!a || !b) return false;
  if (Math.abs(a.ratio - b.ratio) > 0.08) return false;
  let diffSum = 0;
  for (let i = 0; i < a.rgb.length; i += 1) {
    diffSum += Math.abs(a.rgb[i] - b.rgb[i]);
  }
  const mad = diffSum / a.rgb.length;
  return mad <= madThreshold;
}

/**
 * Removes exact and visually identical duplicate project images while
 * preserving the first occurrence of each distinct photo.
 */
export async function deduplicateProjects(projects) {
  const list = Array.isArray(projects) ? projects.filter((p) => p && p.image && !p.isSample) : [];
  const seenUrls = new Set();
  const kept = [];
  const keptSigs = [];

  for (const item of list) {
    if (seenUrls.has(item.image)) {
      continue;
    }
    const sig = await getImageSignature(item.image);
    const isVisualDup = sig && keptSigs.some((existingSig) => signaturesMatch(sig, existingSig));
    if (isVisualDup) {
      continue;
    }
    seenUrls.add(item.image);
    kept.push(item);
    if (sig) keptSigs.push(sig);
  }

  return {
    uniqueProjects: kept,
    removedCount: list.length - kept.length,
  };
}

export async function fetchPublishedProjects() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return DEFAULT_LATEST_PROJECTS;
  }
  try {
    const res = await fetch('/latest-projects.json', { cache: 'no-store' });
    if (!res.ok) return DEFAULT_LATEST_PROJECTS;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return DEFAULT_LATEST_PROJECTS;
    const { uniqueProjects } = await deduplicateProjects(data);
    return uniqueProjects;
  } catch {
    return DEFAULT_LATEST_PROJECTS;
  }
}

export async function loadLatestProjects() {
  try {
    const db = await openDB();
    const raw = await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STORE_KEY);
      getReq.onsuccess = () => resolve(getReq.result);
      getReq.onerror = () => resolve(undefined);
    });

    const hasOverride =
      typeof window !== 'undefined' &&
      window.localStorage?.getItem(LOCAL_OVERRIDE_KEY) === 'true';

    if (Array.isArray(raw) && raw.length > 0) {
      const { uniqueProjects, removedCount } = await deduplicateProjects(raw);
      if (removedCount > 0 || raw.some((p) => p?.isSample)) {
        await saveLatestProjects(uniqueProjects);
      }
      return uniqueProjects;
    }

    if (hasOverride && Array.isArray(raw) && raw.length === 0) {
      return DEFAULT_LATEST_PROJECTS;
    }

    return await fetchPublishedProjects();
  } catch {
    return await fetchPublishedProjects();
  }
}

export async function saveLatestProjects(projects, markOverride = true) {
  try {
    if (markOverride && typeof window !== 'undefined') {
      window.localStorage?.setItem(LOCAL_OVERRIDE_KEY, 'true');
    }
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(projects, STORE_KEY);
      putReq.onsuccess = () => resolve(true);
      putReq.onerror = () => reject(putReq.error);
    });
  } catch {
    return false;
  }
}

/**
 * Reads an image file exactly as uploaded (unmodified pixels/aspect) so the
 * user's original project photographs appear without alteration.
 */
export function readImageFileExact(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

export function exportProjectsSyncFile(projects) {
  const payload = JSON.stringify(projects, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'latest-projects.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseProjectsSyncFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read sync file.'));
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed)) {
          reject(new Error('Invalid sync file format.'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new Error('Invalid JSON file.'));
      }
    };
    reader.readAsText(file);
  });
}

export function verifyAdminCredentials(email, password) {
  return (
    email.trim().toLowerCase() === ADMIN_EMAIL &&
    password.trim() === ADMIN_PASSWORD
  );
}
