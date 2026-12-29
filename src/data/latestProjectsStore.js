// =====================================================
// EFIVE STUDIO — latestProjectsStore.js
// Cloud Blob Persistence, Local Disk Sync, IndexedDB Cache & Deduplication
// =====================================================

export const ADMIN_EMAIL = 'abhimanyu@efivestudio.in';
export const ADMIN_PASSWORD = 'AbhimanyuE5';
export const ADMIN_SESSION_KEY = 'efive_admin_verified_v3';
const ADMIN_PASS_SESSION_KEY = 'efive_admin_token_v3';

const DB_NAME = 'efive_latest_projects_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects_store';
const STORE_KEY = 'latest_projects_list';
const LOCAL_OVERRIDE_KEY = 'efive_latest_projects_override_v1';

export const DEFAULT_LATEST_PROJECTS = [];

let activeDevMigrationPromise = null;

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

async function readIndexedDbProjects() {
  try {
    const db = await openDB();
    const raw = await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STORE_KEY);
      getReq.onsuccess = () => resolve(getReq.result);
      getReq.onerror = () => resolve(undefined);
    });
    return Array.isArray(raw) ? raw : null;
  } catch {
    return null;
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

function getImageSignature(src) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (
      typeof window !== 'undefined' &&
      /^https?:\/\//i.test(src) &&
      !src.startsWith(window.location.origin)
    ) {
      img.crossOrigin = 'anonymous';
    }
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

function sanitizeAsciiFilename(name, fallback = 'project.jpg') {
  const cleaned = String(name || fallback).replace(/[^\w.-]/g, '_');
  return cleaned || fallback;
}

function dataUrlToBlob(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) {
    throw new Error('Invalid image data format');
  }
  const mime = match[1];
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function resolveUploadBlob(fileOrDataUrl) {
  if (typeof fileOrDataUrl === 'string') {
    if (fileOrDataUrl.startsWith('data:')) {
      return dataUrlToBlob(fileOrDataUrl);
    }
    const res = await fetch(fileOrDataUrl);
    if (!res.ok) {
      throw new Error('Could not read local image asset');
    }
    return await res.blob();
  }
  return fileOrDataUrl;
}

export async function fetchCloudProjectsState() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { ok: false, projects: DEFAULT_LATEST_PROJECTS, initialized: false, cloudConfigured: false };
  }
  try {
    const res = await fetch(`/api/projects?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) {
      return { ok: false, projects: DEFAULT_LATEST_PROJECTS, initialized: false, cloudConfigured: false };
    }
    const data = await res.json();
    const list = Array.isArray(data?.projects) ? data.projects : [];
    return {
      ok: true,
      projects: list,
      initialized: Boolean(data?.initialized),
      cloudConfigured: Boolean(data?.cloudConfigured),
      githubConfigured: Boolean(data?.githubConfigured),
      deployHookConfigured: Boolean(data?.deployHookConfigured),
    };
  } catch {
    return { ok: false, projects: DEFAULT_LATEST_PROJECTS, initialized: false, cloudConfigured: false };
  }
}

export async function fetchPublishedProjects() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return DEFAULT_LATEST_PROJECTS;
  }
  try {
    const res = await fetch(`/latest-projects.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return DEFAULT_LATEST_PROJECTS;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return DEFAULT_LATEST_PROJECTS;
    const { uniqueProjects } = await deduplicateProjects(data);
    return uniqueProjects;
  } catch {
    return DEFAULT_LATEST_PROJECTS;
  }
}

async function runWithConcurrency(items, worker, limit = 3) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runNext() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runNext());
  await Promise.all(runners);
  return results;
}

export function triggerLocalDevMigration(localProjects) {
  if (typeof window === 'undefined' || !import.meta.env.DEV) {
    return Promise.resolve(localProjects);
  }
  if (activeDevMigrationPromise) {
    return activeDevMigrationPromise;
  }

  activeDevMigrationPromise = (async () => {
    try {
      const uploadedPairs = await runWithConcurrency(
        localProjects,
        async (item) => {
          if (/^https?:\/\//i.test(item.image)) {
            return { cloudItem: item, localItem: item };
          }
          const blob = await resolveUploadBlob(item.image);
          const safeName = sanitizeAsciiFilename(item.title, `${item.id}.jpg`);
          const res = await fetch('/api/dev-migrate-image', {
            method: 'POST',
            headers: {
              'Content-Type': blob.type || 'image/jpeg',
              'x-project-id': item.id,
              'x-file-name': safeName,
            },
            body: blob,
          });
          if (!res.ok) {
            throw new Error(`Migration image failed (${res.status})`);
          }
          const data = await res.json();
          return {
            cloudItem: { id: item.id, title: item.title, image: data.url, isSample: false },
            localItem: { id: item.id, title: item.title, image: data.localPath || data.url, isSample: false },
          };
        },
        3
      );

      const cloudProjects = uploadedPairs.map((pair) => pair.cloudItem);
      const diskProjects = uploadedPairs.map((pair) => pair.localItem);

      const finishRes = await fetch('/api/dev-migrate-complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cloudProjects, localProjects: diskProjects }),
      });

      if (finishRes.status === 409) {
        const latestCloud = await fetchCloudProjectsState();
        if (latestCloud.ok && latestCloud.initialized) {
          await saveLatestProjects(latestCloud.projects, false);
          window.dispatchEvent(
            new CustomEvent('efive-projects-synced', {
              detail: { projects: latestCloud.projects, syncedToCloud: true },
            })
          );
          return latestCloud.projects;
        }
      }

      if (finishRes.ok) {
        const savedData = await finishRes.json();
        const syncedList = Array.isArray(savedData?.projects) ? savedData.projects : cloudProjects;
        await saveLatestProjects(syncedList, true);
        window.dispatchEvent(
          new CustomEvent('efive-projects-synced', {
            detail: { projects: syncedList, syncedToCloud: Boolean(savedData?.cloudConfigured) },
          })
        );
        return syncedList;
      }
      return localProjects;
    } catch {
      return localProjects;
    } finally {
      activeDevMigrationPromise = null;
    }
  })();

  return activeDevMigrationPromise;
}

export async function loadLatestProjects() {
  const [cloudState, dbProjects] = await Promise.all([
    fetchCloudProjectsState(),
    readIndexedDbProjects(),
  ]);

  if (cloudState.ok && cloudState.initialized) {
    const { uniqueProjects } = await deduplicateProjects(cloudState.projects);
    await saveLatestProjects(uniqueProjects, false);
    return uniqueProjects;
  }

  if (Array.isArray(dbProjects) && dbProjects.length > 0) {
    const { uniqueProjects, removedCount } = await deduplicateProjects(dbProjects);
    if (removedCount > 0 || dbProjects.some((p) => p?.isSample)) {
      await saveLatestProjects(uniqueProjects, true);
    }
    if (import.meta.env.DEV && cloudState.ok && !cloudState.initialized) {
      void triggerLocalDevMigration(uniqueProjects);
    }
    return uniqueProjects;
  }

  const published = await fetchPublishedProjects();
  if (published.length > 0) {
    await saveLatestProjects(published, false);
    if (import.meta.env.DEV && cloudState.ok && !cloudState.initialized) {
      void triggerLocalDevMigration(published);
    }
    return published;
  }

  return DEFAULT_LATEST_PROJECTS;
}

async function blobToDataUrl(blob) {
  if (typeof blob === 'string') return blob;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image blob.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });
}

export async function uploadProjectFile({
  fileOrDataUrl,
  id,
  password,
  fileName = '',
  allowDeferredDataUrl = false,
}) {
  const adminPassword = password || getStoredAdminPassword();
  const blob = await resolveUploadBlob(fileOrDataUrl);
  const contentType = blob.type || 'image/jpeg';
  const safeName = sanitizeAsciiFilename(fileName || blob.name, `${id}.jpg`);

  if (import.meta.env.DEV) {
    const devRes = await fetch('/api/upload-image', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'x-admin-password': adminPassword,
        'x-project-id': id,
        'x-file-name': safeName,
      },
      body: blob,
    });
    if (devRes.status === 401) {
      throw new Error('ADMIN_UNAUTHORIZED');
    }
    if (devRes.ok) {
      const data = await devRes.json();
      if (data?.url) return data.url;
    }
  }

  const tokenRes = await fetch('/api/upload-token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': adminPassword,
    },
    body: JSON.stringify({ id, contentType, fileName: safeName }),
  });

  if (tokenRes.status === 401) {
    throw new Error('ADMIN_UNAUTHORIZED');
  }

  if (tokenRes.ok) {
    const { clientToken, pathname, contentType: resolvedType } = await tokenRes.json();
    const { put: putClientBlob } = await import('@vercel/blob/client');
    const uploaded = await putClientBlob(pathname, blob, {
      access: 'public',
      token: clientToken,
      contentType: resolvedType || contentType,
      multipart: blob.size > 4 * 1024 * 1024,
    });
    return uploaded.url;
  }

  const tokenErrorPayload = await tokenRes.json().catch(() => null);
  const isBlobMissing =
    tokenRes.status === 503 || tokenErrorPayload?.code === 'BLOB_NOT_CONFIGURED';

  if (allowDeferredDataUrl && isBlobMissing && blob.size <= 2.4 * 1024 * 1024) {
    return typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')
      ? fileOrDataUrl
      : blobToDataUrl(blob);
  }

  if (blob.size <= 3.5 * 1024 * 1024) {
    const fallbackRes = await fetch('/api/upload-image', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'x-admin-password': adminPassword,
        'x-project-id': id,
        'x-file-name': safeName,
      },
      body: blob,
    });
    if (fallbackRes.status === 401) {
      throw new Error('ADMIN_UNAUTHORIZED');
    }
    if (fallbackRes.ok) {
      const data = await fallbackRes.json();
      if (data?.url) return data.url;
    }
    const fallbackErr = await fallbackRes.json().catch(() => null);
    if (fallbackErr?.code === 'BLOB_NOT_CONFIGURED' && allowDeferredDataUrl) {
      return typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')
        ? fileOrDataUrl
        : blobToDataUrl(blob);
    }
    if (fallbackErr?.error) {
      throw new Error(fallbackErr.error);
    }
  }

  throw new Error(tokenErrorPayload?.error || 'Cloud image upload failed. Please try again.');
}

export async function saveCloudProjects(projects, password) {
  const adminPassword = password || getStoredAdminPassword();
  const list = Array.isArray(projects) ? projects : [];
  const inlineDataBytes = list.reduce(
    (sum, item) => sum + (String(item?.image || '').startsWith('data:') ? item.image.length : 0),
    0
  );
  const allowDeferredDataUrl = inlineDataBytes <= 2.8 * 1024 * 1024;
  const prepared = [];

  for (const item of list) {
    if (!item || !item.image || item.isSample) continue;
    if (item.image.startsWith('data:') || (item.image.startsWith('/projects/') && !import.meta.env.DEV)) {
      const uploadedUrl = await uploadProjectFile({
        fileOrDataUrl: item.image,
        id: item.id,
        password: adminPassword,
        fileName: item.title,
        allowDeferredDataUrl,
      });
      prepared.push({ id: item.id, title: item.title, image: uploadedUrl, isSample: false });
    } else {
      prepared.push({ id: item.id, title: item.title, image: item.image, isSample: false });
    }
  }

  const res = await fetch('/api/projects', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': adminPassword,
    },
    body: JSON.stringify({ projects: prepared }),
  });

  if (res.status === 401) {
    throw new Error('ADMIN_UNAUTHORIZED');
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(errBody?.error || 'Failed to save projects to Vercel Cloud');
  }

  const data = await res.json();
  const savedProjects = Array.isArray(data?.projects) ? data.projects : prepared;
  await saveLatestProjects(savedProjects, true);
  return {
    projects: savedProjects,
    previewMap: data?.previewMap || {},
    cloudConfigured: Boolean(data?.cloudConfigured),
    githubConfigured: Boolean(data?.githubConfigured),
    githubSynced: Boolean(data?.githubSynced),
    githubCommitSha: data?.githubCommitSha || '',
    githubCommitUrl: data?.githubCommitUrl || '',
    githubError: data?.githubError || '',
    vercelDeployTriggered: Boolean(data?.vercelDeployTriggered),
    savedLocalOnly: Boolean(data?.savedLocalOnly),
  };
}

/**
 * Reads the exact image file as an unaltered base64 Data URL for local deduplication preview.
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

export function getStoredAdminPassword() {
  try {
    return window.sessionStorage.getItem(ADMIN_PASS_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAdminSession(password) {
  try {
    window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    window.sessionStorage.setItem(ADMIN_PASS_SESSION_KEY, String(password || ''));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAdminSession() {
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.sessionStorage.removeItem(ADMIN_PASS_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isAdminSessionActive() {
  try {
    return (
      window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true' &&
      Boolean(window.sessionStorage.getItem(ADMIN_PASS_SESSION_KEY))
    );
  } catch {
    return false;
  }
}

export function verifyAdminCredentials(email, password) {
  return (
    String(email || '').trim().toLowerCase() === ADMIN_EMAIL &&
    String(password || '') === ADMIN_PASSWORD
  );
}
