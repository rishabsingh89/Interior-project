// =====================================================
// EFIVE STUDIO — showcaseProjectsStore.js
// Grouped Project Portfolios (Hero + Thumbnail Gallery), Cloud Sync & Clipboard Paste Helpers
// =====================================================

import {
  getStoredAdminPassword,
  uploadProjectFile,
} from './latestProjectsStore.js';

const SHOWCASE_SYNC_CHANNEL = 'efive_showcase_live_sync_v1';
const SHOWCASE_SYNC_PING_KEY = 'efive_showcase_sync_ping_v1';
const LEGACY_CHRONO_BASE_MS = Date.UTC(2026, 11, 1, 12, 0, 0);
const localPreviewFallbackMap = new Map();
let inflightPublicShowcasePromise = null;
let cachedPublicShowcase = null;
let cachedPublicShowcaseAt = 0;
const PUBLIC_SHOWCASE_TTL_MS = 10000;

function parseProjectTimestampMs(value) {
  if (!value) return 0;
  const ms = Date.parse(String(value));
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Sorts published projects newest-first by original publication timestamp (`publishedAt`)
 * and dynamically computes 1-based two-digit numbers (`Project 01`, `Project 02`, ...).
 */
export function getDynamicShowcaseProjects(list = []) {
  if (!Array.isArray(list)) return [];
  const indexed = list.map((proj, idx) => ({ proj, idx })).filter((item) => item.proj);

  const published = indexed
    .filter(
      (item) =>
        item.proj.status !== 'draft' &&
        Array.isArray(item.proj.images) &&
        item.proj.images.length > 0
    )
    .sort((a, b) => {
      const bMs = parseProjectTimestampMs(b.proj.publishedAt || b.proj.createdAt);
      const aMs = parseProjectTimestampMs(a.proj.publishedAt || a.proj.createdAt);
      if (bMs !== aMs) return bMs - aMs;
      return a.idx - b.idx;
    })
    .map((item, sortedIdx) => {
      const displayNumber = String(sortedIdx + 1).padStart(2, '0');
      const displayCode = `Project ${displayNumber}`;
      return {
        ...item.proj,
        displayNumber,
        displayCode,
        isLatest: sortedIdx === 0,
        projectNumber: displayCode,
        code: displayCode,
      };
    });

  const drafts = indexed
    .filter(
      (item) =>
        item.proj.status === 'draft' &&
        Array.isArray(item.proj.images) &&
        item.proj.images.length > 0
    )
    .sort((a, b) => {
      const bMs = parseProjectTimestampMs(b.proj.updatedAt || b.proj.createdAt);
      const aMs = parseProjectTimestampMs(a.proj.updatedAt || a.proj.createdAt);
      if (bMs !== aMs) return bMs - aMs;
      return a.idx - b.idx;
    })
    .map((item) => ({
      ...item.proj,
      displayNumber: '',
      displayCode: item.proj.projectName || 'Draft',
      isLatest: false,
      projectNumber: item.proj.projectName || 'Draft',
      code: item.proj.projectName || 'Draft',
    }));

  return [...published, ...drafts];
}

export function getDistinctProjectName(project) {
  const raw = String(project?.projectName || '').trim();
  if (!raw || /^Project\s+\d+$/i.test(raw)) return '';
  return raw;
}

export function getDynamicPublishedProjects(list = []) {
  return getDynamicShowcaseProjects(list).filter((proj) => proj.status !== 'draft');
}

export function notifyShowcaseProjectsUpdated() {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.BroadcastChannel === 'function') {
      const bc = new window.BroadcastChannel(SHOWCASE_SYNC_CHANNEL);
      bc.postMessage({ type: 'showcase-updated', at: Date.now() });
      bc.close();
    }
  } catch {
    // ignore BroadcastChannel unavailability
  }
  try {
    window.localStorage?.setItem(SHOWCASE_SYNC_PING_KEY, String(Date.now()));
  } catch {
    // ignore storage restrictions
  }
}

export function subscribeShowcaseUpdates(onExternalUpdate) {
  if (typeof window === 'undefined' || typeof onExternalUpdate !== 'function') {
    return () => {};
  }
  let bc = null;
  try {
    if (typeof window.BroadcastChannel === 'function') {
      bc = new window.BroadcastChannel(SHOWCASE_SYNC_CHANNEL);
      bc.onmessage = (event) => {
        if (event?.data?.type === 'showcase-updated') {
          onExternalUpdate();
        }
      };
    }
  } catch {
    bc = null;
  }
  const onStorage = (e) => {
    if (e.key === SHOWCASE_SYNC_PING_KEY) {
      onExternalUpdate();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      bc?.close();
    } catch {
      // ignore close errors
    }
  };
}

export const ALLOWED_PROJECT_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
export const ALLOWED_PROJECT_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export function isSupportedProjectImageFile(file) {
  if (!file) return false;
  const type = String(file.type || '').toLowerCase().trim();
  if (ALLOWED_PROJECT_IMAGE_MIMES.has(type)) return true;
  if (!type) {
    const ext = String(file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || '';
    return ALLOWED_PROJECT_IMAGE_EXTENSIONS.includes(ext);
  }
  return false;
}

export function slugifyProjectText(input = '') {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function buildUniqueProjectSlug(baseText, allProjects = [], excludeId = '') {
  const base = slugifyProjectText(baseText) || `project-${Date.now()}`;
  const used = new Set(
    (Array.isArray(allProjects) ? allProjects : [])
      .filter((p) => p && p.id !== excludeId && p.slug)
      .map((p) => String(p.slug).toLowerCase())
  );
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) {
    n += 1;
  }
  return `${base}-${n}`;
}

export function normalizeShowcaseProjectRecord(project, idx = 0) {
  if (!project || typeof project !== 'object') return null;
  const rawImages = Array.isArray(project.images) ? project.images : [];
  if (rawImages.length === 0) return null;

  const legacyFallbackIso = new Date(LEGACY_CHRONO_BASE_MS - idx * 60000).toISOString();
  const projectTitle = String(
    project.projectTitle || project.subtitle || 'Architecture & Interior Design'
  ).trim();
  const projectName = String(
    project.projectName || projectTitle || project.code || 'Architectural Commission'
  ).trim();
  const projectNumber = String(project.projectNumber || project.code || '').trim();

  let images = rawImages
    .map((entry, j) => {
      const imgUrl = typeof entry === 'string' ? entry.trim() : String(entry?.image || '').trim();
      if (!imgUrl) return null;
      const label = String(entry?.label || entry?.title || '').trim();
      const title = String(entry?.title || entry?.label || '').trim();
      return {
        id: String(entry?.id || `sc-img-${idx + 1}-${j + 1}`),
        image: imgUrl,
        label,
        title,
        caption: String(entry?.caption || '').trim(),
        alt: String(
          entry?.alt ||
            [projectName || projectNumber, title || label || `View ${j + 1}`, 'by Efive Studio']
              .filter(Boolean)
              .join(' — ')
        ).trim(),
      };
    })
    .filter(Boolean);

  if (images.length === 0) return null;

  const coverIdx = images.findIndex(
    (img) =>
      (project.coverImageId && img.id === project.coverImageId) ||
      (project.coverImage && img.image === project.coverImage)
  );
  if (coverIdx > 0) {
    const copy = [...images];
    const [picked] = copy.splice(coverIdx, 1);
    copy.unshift(picked);
    images = copy;
  }

  const cover = images[0];
  const slug =
    slugifyProjectText(project.slug) ||
    slugifyProjectText(projectName || projectTitle) ||
    slugifyProjectText(project.id) ||
    `project-${idx + 1}`;
  const status = String(project.status || '').toLowerCase() === 'draft' ? 'draft' : 'published';
  const createdAt = String(project.createdAt || legacyFallbackIso);
  const updatedAt = String(project.updatedAt || '');
  const publishedAt =
    status === 'published'
      ? String(project.publishedAt || project.createdAt || legacyFallbackIso)
      : String(project.publishedAt || '');

  return {
    id: String(project.id || `sc-proj-${idx + 1}`),
    code: projectNumber || projectName,
    projectNumber: projectNumber || projectName,
    displayNumber: project.displayNumber || '',
    displayCode: project.displayCode || projectNumber || projectName,
    isLatest: Boolean(project.isLatest),
    projectName,
    projectTitle,
    subtitle: projectTitle,
    slug,
    description: String(project.description || '').trim(),
    location: String(project.location || '').trim(),
    size: String(project.size || '').trim(),
    projectType: String(project.projectType || '').trim(),
    category: String(project.category || '').trim(),
    scope: String(project.scope || '').trim(),
    coverImage: cover.image,
    coverImageId: cover.id,
    seoTitle: String(project.seoTitle || '').trim(),
    metaDescription: String(project.metaDescription || '').trim(),
    imageAlt: String(project.imageAlt || cover.alt || '').trim(),
    status,
    createdAt,
    updatedAt,
    publishedAt,
    images,
  };
}

export function rememberShowcasePreviewFallback(id, dataUrl) {
  if (!id || !dataUrl || !String(dataUrl).startsWith('data:')) return;
  localPreviewFallbackMap.set(id, dataUrl);
}

export function getShowcasePreviewFallback(id) {
  return id ? localPreviewFallbackMap.get(id) || '' : '';
}

export const DEFAULT_SHOWCASE_PROJECTS = [];

export const QUICK_ROOM_LABELS = [
  'Living Area',
  'Bedroom',
  'Modular Kitchen',
  'Dining Area',
  'Study / Work Area',
  'Bathroom',
  'Main Elevation',
  'Facade Detail',
  'Entrance Porch',
  'Courtyard View',
];

// Dynamic showcase data relies directly on persistent backend endpoints (/api/showcase-projects & /showcase-projects.json)

export function deriveRoomLabel(fileName, index) {
  const base = String(fileName || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (
    !base ||
    /^(img|dsc|pxl|whatsapp|image|photo|screenshot|untitled|scan)/i.test(base)
  ) {
    return index === 0 ? 'Main View' : `View ${String(index + 1).padStart(2, '0')}`;
  }

  return base
    .split(' ')
    .slice(0, 4)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function extractImagesFromClipboardData(clipboardData) {
  if (!clipboardData) return [];
  const collected = [];
  const seenKeys = new Set();

  const addFile = (file) => {
    if (!file || !String(file.type || '').startsWith('image/')) return;
    const key = `${file.name}-${file.size}-${file.type}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    collected.push(file);
  };

  if (clipboardData.files?.length) {
    for (const file of clipboardData.files) {
      addFile(file);
    }
  }

  if (clipboardData.items?.length) {
    for (const item of clipboardData.items) {
      if (item.kind === 'file' && String(item.type || '').startsWith('image/')) {
        const file = item.getAsFile();
        addFile(file);
      }
    }
  }

  return collected;
}

export async function readImagesFromNavigatorClipboard() {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
    throw new Error('CLIPBOARD_READ_UNSUPPORTED');
  }

  const items = await navigator.clipboard.read();
  const files = [];
  let idx = 0;

  for (const item of items) {
    const imgType = item.types.find((t) => t.startsWith('image/'));
    if (!imgType) continue;
    const blob = await item.getType(imgType);
    const ext = imgType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
    idx += 1;
    files.push(new File([blob], `pasted-project-${Date.now()}-${idx}.${ext}`, { type: imgType }));
  }

  return files;
}

export function readShowcaseCacheSync() {
  return null;
}

export async function fetchCloudShowcaseState(options = {}) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return {
      ok: false,
      projects: DEFAULT_SHOWCASE_PROJECTS,
      initialized: false,
      cloudConfigured: false,
      githubConfigured: false,
      deployHookConfigured: false,
    };
  }
  const { includeDrafts = false, password = '', force = false } = options || {};
  const adminPassword = includeDrafts ? password || getStoredAdminPassword() : '';
  const bypassCache = Boolean((includeDrafts && adminPassword) || force);
  const url = bypassCache
    ? `/api/showcase-projects?${includeDrafts && adminPassword ? 'includeDrafts=1&' : ''}t=${Date.now()}`
    : '/api/showcase-projects';
  const headers = adminPassword ? { 'x-admin-password': adminPassword } : undefined;
  try {
    const res = await fetch(url, {
      cache: bypassCache ? 'no-store' : 'default',
      headers,
    });
    if (!res.ok) {
      return {
        ok: false,
        projects: DEFAULT_SHOWCASE_PROJECTS,
        initialized: false,
        cloudConfigured: false,
        githubConfigured: false,
        deployHookConfigured: false,
      };
    }
    const data = await res.json();
    const list = (Array.isArray(data?.projects) ? data.projects : [])
      .map((p, idx) => normalizeShowcaseProjectRecord(p, idx))
      .filter(Boolean);
    return {
      ok: true,
      projects: list,
      initialized: Boolean(data?.initialized),
      cloudConfigured: Boolean(data?.cloudConfigured),
      githubConfigured: Boolean(data?.githubConfigured),
      deployHookConfigured: Boolean(data?.deployHookConfigured),
    };
  } catch {
    return {
      ok: false,
      projects: DEFAULT_SHOWCASE_PROJECTS,
      initialized: false,
      cloudConfigured: false,
      githubConfigured: false,
      deployHookConfigured: false,
    };
  }
}

export async function fetchStaticShowcaseProjects({ force = false } = {}) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return DEFAULT_SHOWCASE_PROJECTS;
  }
  try {
    const res = await fetch(
      force ? `/showcase-projects.json?t=${Date.now()}` : '/showcase-projects.json',
      { cache: force ? 'no-store' : 'default' }
    );
    if (!res.ok) return DEFAULT_SHOWCASE_PROJECTS;
    const data = await res.json();
    if (!Array.isArray(data)) return DEFAULT_SHOWCASE_PROJECTS;
    return data
      .map((p, idx) => normalizeShowcaseProjectRecord(p, idx))
      .filter((p) => p && p.status !== 'draft');
  } catch {
    return DEFAULT_SHOWCASE_PROJECTS;
  }
}

export async function loadShowcaseProjects(arg = {}) {
  const opts = typeof arg === 'function' ? { onFastReady: arg } : arg || {};
  const { onFastReady, includeDrafts = false, password = '', force = false } = opts;

  if (!includeDrafts && !force) {
    if (cachedPublicShowcase && Date.now() - cachedPublicShowcaseAt < PUBLIC_SHOWCASE_TTL_MS) {
      if (typeof onFastReady === 'function') onFastReady(cachedPublicShowcase);
      return cachedPublicShowcase;
    }
    if (inflightPublicShowcasePromise) {
      const shared = await inflightPublicShowcasePromise;
      if (typeof onFastReady === 'function' && Array.isArray(shared) && shared.length > 0) {
        onFastReady(shared);
      }
      return shared;
    }
  }

  const runLoad = async () => {
    const staticPromise = fetchStaticShowcaseProjects({ force: includeDrafts || force }).then((published) => {
      const ordered = getDynamicPublishedProjects(published);
      if (ordered.length > 0 && typeof onFastReady === 'function') {
        onFastReady(ordered);
      }
      return ordered;
    });

    const [cloud, published] = await Promise.all([
      fetchCloudShowcaseState({ includeDrafts, password, force }),
      staticPromise,
    ]);

    let result = DEFAULT_SHOWCASE_PROJECTS;
    if (cloud.ok && cloud.initialized) {
      const orderedCloud = getDynamicShowcaseProjects(cloud.projects);
      result = includeDrafts
        ? orderedCloud
        : orderedCloud.filter((p) => p?.status !== 'draft');
    } else if (published.length > 0) {
      result = published;
    }

    if (!includeDrafts) {
      cachedPublicShowcase = result;
      cachedPublicShowcaseAt = Date.now();
    }
    return result;
  };

  if (!includeDrafts && !force) {
    inflightPublicShowcasePromise = runLoad().finally(() => {
      inflightPublicShowcasePromise = null;
    });
    return inflightPublicShowcasePromise;
  }

  return runLoad();
}

export async function saveShowcaseProjects(projects, passwordOverride, options = {}) {
  const { onProgress } = options || {};
  const adminPassword = passwordOverride || getStoredAdminPassword();
  const list = Array.isArray(projects) ? projects : [];
  let pendingDataBytes = 0;
  let totalUploadSteps = 0;
  for (const proj of list) {
    for (const imgEntry of Array.isArray(proj?.images) ? proj.images : []) {
      const s = String(imgEntry?.image || '');
      if (s.startsWith('data:')) {
        pendingDataBytes += s.length;
        totalUploadSteps += 1;
      }
    }
  }
  const allowDeferredDataUrl = pendingDataBytes <= 2.8 * 1024 * 1024;
  const prepared = [];
  let uploadCounter = 0;

  for (let pIdx = 0; pIdx < list.length; pIdx += 1) {
    const project = list[pIdx];
    if (!project || !Array.isArray(project.images) || project.images.length === 0) continue;
    const uploadedImages = [];

    for (const imgEntry of project.images) {
      if (!imgEntry?.image) continue;
      let finalUrl = imgEntry.image;
      if (finalUrl.startsWith('data:')) {
        uploadCounter += 1;
        onProgress?.({
          current: uploadCounter,
          total: totalUploadSteps,
          label: imgEntry.title || imgEntry.label || `Photo ${uploadCounter}`,
        });
        rememberShowcasePreviewFallback(imgEntry.id, finalUrl);
        finalUrl = await uploadProjectFile({
          fileOrDataUrl: finalUrl,
          id: imgEntry.id || `sc-${Date.now()}`,
          password: adminPassword,
          fileName: imgEntry.title || imgEntry.label || 'project-view.webp',
          allowDeferredDataUrl,
        });
      }
      uploadedImages.push({
        id: imgEntry.id,
        image: finalUrl,
        label: String(imgEntry.label || imgEntry.title || '').trim(),
        title: String(imgEntry.title || imgEntry.label || '').trim(),
        caption: String(imgEntry.caption || '').trim(),
        alt: String(imgEntry.alt || '').trim(),
      });
    }

    if (uploadedImages.length > 0) {
      const normalized = normalizeShowcaseProjectRecord({ ...project, images: uploadedImages }, pIdx);
      if (normalized) {
        prepared.push(normalized);
      }
    }
  }

  const res = await fetch('/api/showcase-projects', {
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
    const err = new Error(
      errBody?.error || 'Failed to persist project changes to backend storage.'
    );
    if (errBody?.code) err.code = errBody.code;
    throw err;
  }

  const data = await res.json();
  const saved = getDynamicShowcaseProjects(
    (Array.isArray(data?.projects) ? data.projects : prepared)
      .map((p, idx) => normalizeShowcaseProjectRecord(p, idx))
      .filter(Boolean)
  );
  if (data?.previewMap && typeof data.previewMap === 'object') {
    Object.entries(data.previewMap).forEach(([id, dataUrl]) => {
      rememberShowcasePreviewFallback(id, dataUrl);
    });
  }
  notifyShowcaseProjectsUpdated();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('efive-showcase-updated', { detail: { projects: saved } }));
  }
  return {
    projects: saved,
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
