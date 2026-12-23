// =====================================================
// EFIVE STUDIO — showcaseProjectsStore.js
// Grouped Project Portfolios (Hero + Thumbnail Gallery), Cloud Sync & Clipboard Paste Helpers
// =====================================================

import {
  getStoredAdminPassword,
  uploadProjectFile,
} from './latestProjectsStore.js';

const SHOWCASE_CACHE_KEY = 'efive_showcase_projects_cache_v1';
const localPreviewFallbackMap = new Map();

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

function readShowcaseCache() {
  try {
    const raw = window.localStorage.getItem(SHOWCASE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeShowcaseCache(projects) {
  try {
    const light = Array.isArray(projects)
      ? projects.map((p) => ({
          ...p,
          images: (p.images || []).filter((img) => img?.image && !img.image.startsWith('data:')),
        }))
      : [];
    window.localStorage.setItem(SHOWCASE_CACHE_KEY, JSON.stringify(light));
  } catch {
    // ignore storage quota errors
  }
}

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
  if (typeof window === 'undefined') return null;
  return readShowcaseCache();
}

export async function fetchCloudShowcaseState() {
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
  try {
    const res = await fetch(`/api/showcase-projects?t=${Date.now()}`, { cache: 'no-store' });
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
    return {
      ok: true,
      projects: Array.isArray(data?.projects) ? data.projects : [],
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

export async function fetchStaticShowcaseProjects() {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return DEFAULT_SHOWCASE_PROJECTS;
  }
  try {
    const res = await fetch(`/showcase-projects.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return DEFAULT_SHOWCASE_PROJECTS;
    const data = await res.json();
    return Array.isArray(data) ? data : DEFAULT_SHOWCASE_PROJECTS;
  } catch {
    return DEFAULT_SHOWCASE_PROJECTS;
  }
}

export async function loadShowcaseProjects(onFastReady) {
  const staticPromise = fetchStaticShowcaseProjects().then((published) => {
    if (published.length > 0 && typeof onFastReady === 'function') {
      onFastReady(published);
    }
    return published;
  });

  const [cloud, published] = await Promise.all([fetchCloudShowcaseState(), staticPromise]);

  if (cloud.ok && cloud.initialized) {
    writeShowcaseCache(cloud.projects);
    return cloud.projects;
  }

  if (published.length > 0) {
    writeShowcaseCache(published);
    return published;
  }

  const cached = readShowcaseCache();
  if (cached && cached.length > 0) {
    return cached;
  }

  return DEFAULT_SHOWCASE_PROJECTS;
}

export async function saveShowcaseProjects(projects, passwordOverride) {
  const adminPassword = passwordOverride || getStoredAdminPassword();
  const list = Array.isArray(projects) ? projects : [];
  let pendingDataBytes = 0;
  for (const proj of list) {
    for (const imgEntry of Array.isArray(proj?.images) ? proj.images : []) {
      const s = String(imgEntry?.image || '');
      if (s.startsWith('data:')) pendingDataBytes += s.length;
    }
  }
  const allowDeferredDataUrl = pendingDataBytes <= 2.8 * 1024 * 1024;
  const prepared = [];

  for (const project of list) {
    if (!project || !Array.isArray(project.images) || project.images.length === 0) continue;
    const uploadedImages = [];

    for (const imgEntry of project.images) {
      if (!imgEntry?.image) continue;
      let finalUrl = imgEntry.image;
      if (finalUrl.startsWith('data:')) {
        rememberShowcasePreviewFallback(imgEntry.id, finalUrl);
        finalUrl = await uploadProjectFile({
          fileOrDataUrl: finalUrl,
          id: imgEntry.id || `sc-${Date.now()}`,
          password: adminPassword,
          fileName: imgEntry.label || 'project-view.jpg',
          allowDeferredDataUrl,
        });
      }
      uploadedImages.push({
        id: imgEntry.id,
        image: finalUrl,
        label: String(imgEntry.label || '').trim(),
      });
    }

    if (uploadedImages.length > 0) {
      prepared.push({
        id: project.id,
        code: String(project.code || 'Project').trim(),
        subtitle: String(project.subtitle || 'Interior Design').trim(),
        location: String(project.location || '').trim(),
        size: String(project.size || '').trim(),
        projectType: String(project.projectType || '').trim(),
        category: String(project.category || '').trim(),
        scope: String(project.scope || '').trim(),
        images: uploadedImages,
      });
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
    const errMsg = errBody?.error || 'Failed to save showcase projects to cloud.';
    if (/BLOB_READ_WRITE_TOKEN/i.test(errMsg)) {
      writeShowcaseCache(prepared);
      return {
        projects: prepared,
        cloudConfigured: false,
        githubConfigured: false,
        githubSynced: false,
        vercelDeployTriggered: false,
        savedLocalOnly: true,
      };
    }
    throw new Error(errMsg);
  }

  const data = await res.json();
  const saved = Array.isArray(data?.projects) ? data.projects : prepared;
  if (data?.previewMap && typeof data.previewMap === 'object') {
    Object.entries(data.previewMap).forEach(([id, dataUrl]) => {
      rememberShowcasePreviewFallback(id, dataUrl);
    });
  }
  writeShowcaseCache(saved);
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
