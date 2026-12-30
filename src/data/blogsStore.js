// =====================================================
// EFIVE STUDIO — blogsStore.js
// Blog Categories, Articles State, Gallery Images, Drafts & Cloud/GitHub Sync
// =====================================================

import { BLOG_CATEGORIES, BLOG_POSTS } from './blogData.js';
import { getStoredAdminPassword, uploadProjectFile } from './latestProjectsStore.js';

const BLOGS_CACHE_KEY = 'efive_studio_blogs_cache_v2';
const BLOGS_SYNC_CHANNEL = 'efive_blogs_live_sync_v1';
const BLOGS_SYNC_PING_KEY = 'efive_blogs_sync_ping_v1';
let inflightBlogsPromise = null;

export const DEFAULT_BLOG_CATEGORIES = BLOG_CATEGORIES.filter((cat) => cat !== 'All');
export const DEFAULT_BLOG_POSTS = BLOG_POSTS;

export function slugifyBlogText(input = '') {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function buildUniqueBlogSlug(baseText, allPosts = [], excludeId = '') {
  const base = slugifyBlogText(baseText) || `blog-${Date.now()}`;
  const used = new Set(
    (Array.isArray(allPosts) ? allPosts : [])
      .filter((p) => p && p.id !== excludeId)
      .map((p) => String(p.slug || p.id || '').toLowerCase())
      .filter(Boolean)
  );
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) {
    n += 1;
  }
  return `${base}-${n}`;
}

export function notifyBlogsUpdated() {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.BroadcastChannel === 'function') {
      const bc = new window.BroadcastChannel(BLOGS_SYNC_CHANNEL);
      bc.postMessage({ type: 'blogs-updated', at: Date.now() });
      bc.close();
    }
  } catch {
    // ignore BroadcastChannel unavailability
  }
  try {
    window.localStorage?.setItem(BLOGS_SYNC_PING_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function subscribeBlogsUpdates(onExternalUpdate) {
  if (typeof window === 'undefined' || typeof onExternalUpdate !== 'function') {
    return () => {};
  }
  let bc = null;
  try {
    if (typeof window.BroadcastChannel === 'function') {
      bc = new window.BroadcastChannel(BLOGS_SYNC_CHANNEL);
      bc.onmessage = (event) => {
        if (event?.data?.type === 'blogs-updated') {
          onExternalUpdate();
        }
      };
    }
  } catch {
    bc = null;
  }
  const onStorage = (e) => {
    if (e.key === BLOGS_SYNC_PING_KEY) {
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

function sanitizeCategories(categories = [], posts = []) {
  const source = Array.isArray(categories) && categories.length > 0
    ? categories
    : DEFAULT_BLOG_CATEGORIES;
  const seen = new Set();
  const cleaned = [];

  for (const cat of source) {
    const label = String(cat || '').trim();
    if (!label || label.toLowerCase() === 'all') continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(label);
  }

  for (const post of posts) {
    const label = String(post?.category || '').trim();
    if (!label || label.toLowerCase() === 'all') continue;
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(label);
    }
  }

  return cleaned.length > 0 ? cleaned : [...DEFAULT_BLOG_CATEGORIES];
}

export function normalizeBlogPostRecord(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || `blog-${idx + 1}`).trim();
  const title = String(raw.title || 'Untitled Blog Post').trim();
  const slug = slugifyBlogText(raw.slug || id || title) || id;
  const status = String(raw.status || '').toLowerCase() === 'draft' ? 'draft' : 'published';

  const rawImages = Array.isArray(raw.images) ? raw.images : [];
  const seenUrls = new Set();
  let images = [];
  for (let j = 0; j < rawImages.length; j += 1) {
    const entry = rawImages[j];
    const url = typeof entry === 'string' ? entry.trim() : String(entry?.image || '').trim();
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    const label = String(entry?.label || entry?.title || '').trim();
    const imgTitle = String(entry?.title || entry?.label || '').trim();
    images.push({
      id: String(entry?.id || `${id}-img-${j + 1}`),
      image: url,
      label,
      title: imgTitle || label,
      caption: String(entry?.caption || '').trim(),
      alt: String(entry?.alt || title).trim(),
    });
  }

  const explicitCover = String(raw.coverImage || '').trim();
  if (images.length === 0) {
    images = [
      {
        id: String(raw.coverImageId || `${id}-cover`),
        image: explicitCover || '/hero/hero-1-wide.webp',
        label: 'Cover Image',
        title: 'Cover Image',
        caption: '',
        alt: String(raw.imageAlt || title).trim(),
      },
    ];
  } else if (raw.coverImageId || explicitCover) {
    const coverIdx = images.findIndex(
      (img) =>
        (raw.coverImageId && img.id === raw.coverImageId) ||
        (explicitCover && img.image === explicitCover)
    );
    if (coverIdx > 0) {
      const reordered = [...images];
      const [picked] = reordered.splice(coverIdx, 1);
      reordered.unshift(picked);
      images = reordered;
    }
  }

  const cover = images[0];
  const nowIso = new Date().toISOString();
  const createdAt = String(raw.createdAt || nowIso);
  const updatedAt = String(raw.updatedAt || nowIso);
  const publishedAt =
    status === 'published'
      ? String(raw.publishedAt || raw.createdAt || nowIso)
      : String(raw.publishedAt || '');

  return {
    ...raw,
    id,
    slug,
    status,
    title,
    coverImage: cover.image,
    coverImageId: cover.id,
    seoTitle: String(raw.seoTitle || '').trim(),
    metaDescription: String(raw.metaDescription || '').trim(),
    imageAlt: String(raw.imageAlt || cover.alt || title).trim(),
    createdAt,
    updatedAt,
    ...(publishedAt ? { publishedAt } : {}),
    images,
  };
}

function normalizeBlogState(raw, { includeDrafts = true } = {}) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const sourcePosts =
    Array.isArray(obj.posts) && obj.posts.length > 0 ? obj.posts : DEFAULT_BLOG_POSTS;
  const normalizedPosts = sourcePosts
    .map((p, i) => normalizeBlogPostRecord(p, i))
    .filter(Boolean);
  const filteredPosts = includeDrafts
    ? normalizedPosts
    : normalizedPosts.filter((p) => p.status !== 'draft');
  const categories = sanitizeCategories(obj.categories, filteredPosts.length ? filteredPosts : normalizedPosts);
  return { categories, posts: filteredPosts };
}

export function readBlogsCacheSync() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BLOGS_CACHE_KEY);
    if (!raw) return null;
    return normalizeBlogState(JSON.parse(raw), { includeDrafts: false });
  } catch {
    return null;
  }
}

function writeBlogsCache(state) {
  try {
    const clean = normalizeBlogState(state, { includeDrafts: false });
    window.localStorage.setItem(BLOGS_CACHE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchCloudBlogsState(options = {}) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return {
      ok: false,
      categories: DEFAULT_BLOG_CATEGORIES,
      posts: DEFAULT_BLOG_POSTS,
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
    ? `/api/blogs?${includeDrafts && adminPassword ? 'includeDrafts=1&' : ''}t=${Date.now()}`
    : '/api/blogs';
  const headers = adminPassword ? { 'x-admin-password': adminPassword } : undefined;

  try {
    const res = await fetch(url, { cache: bypassCache ? 'no-store' : 'default', headers });
    if (!res.ok) {
      return {
        ok: false,
        categories: DEFAULT_BLOG_CATEGORIES,
        posts: DEFAULT_BLOG_POSTS,
        initialized: false,
        cloudConfigured: false,
        githubConfigured: false,
        deployHookConfigured: false,
      };
    }
    const data = await res.json();
    const state = normalizeBlogState(
      { categories: data?.categories, posts: data?.posts },
      { includeDrafts: Boolean(includeDrafts && adminPassword) }
    );
    return {
      ok: true,
      ...state,
      initialized: Boolean(data?.initialized),
      cloudConfigured: Boolean(data?.cloudConfigured),
      githubConfigured: Boolean(data?.githubConfigured),
      deployHookConfigured: Boolean(data?.deployHookConfigured),
    };
  } catch {
    return {
      ok: false,
      categories: DEFAULT_BLOG_CATEGORIES,
      posts: DEFAULT_BLOG_POSTS,
      initialized: false,
      cloudConfigured: false,
      githubConfigured: false,
      deployHookConfigured: false,
    };
  }
}

export async function loadBlogsState(arg, extraOpts = {}) {
  const opts =
    typeof arg === 'function' ? { ...extraOpts, onFastReady: arg } : arg || {};
  const { onFastReady, includeDrafts = false, password = '', force = false } = opts;

  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return normalizeBlogState(
      { categories: DEFAULT_BLOG_CATEGORIES, posts: DEFAULT_BLOG_POSTS },
      { includeDrafts }
    );
  }

  const cached = !includeDrafts ? readBlogsCacheSync() : null;
  if (cached && typeof onFastReady === 'function') {
    onFastReady(cached);
  }

  if (!includeDrafts && !force && inflightBlogsPromise) {
    return inflightBlogsPromise;
  }

  const runLoad = async () => {
    const cloud = await fetchCloudBlogsState({ includeDrafts, password, force });
    if (cloud.ok && cloud.initialized && cloud.posts.length > 0) {
      if (!includeDrafts) writeBlogsCache(cloud);
      return { categories: cloud.categories, posts: cloud.posts };
    }

    try {
      const staticRes = await fetch(
        includeDrafts || force ? `/blogs.json?t=${Date.now()}` : '/blogs.json',
        { cache: includeDrafts || force ? 'no-store' : 'default' }
      );
      if (staticRes.ok) {
        const staticData = await staticRes.json();
        if (Array.isArray(staticData?.posts) && staticData.posts.length > 0) {
          const normalizedStatic = normalizeBlogState(staticData, { includeDrafts });
          if (!includeDrafts) writeBlogsCache(normalizedStatic);
          return normalizedStatic;
        }
      }
    } catch {
      // ignore static fallback errors
    }

    const fallback =
      cached ||
      normalizeBlogState(
        { categories: DEFAULT_BLOG_CATEGORIES, posts: DEFAULT_BLOG_POSTS },
        { includeDrafts }
      );
    if (!includeDrafts) writeBlogsCache(fallback);
    return fallback;
  };

  if (!includeDrafts && !force) {
    inflightBlogsPromise = runLoad().finally(() => {
      inflightBlogsPromise = null;
    });
    return inflightBlogsPromise;
  }

  return runLoad();
}

export async function saveCloudBlogs(
  { categories, posts, imageFilesMap = {}, onProgress } = {},
  passwordOverride
) {
  const adminPassword = passwordOverride || getStoredAdminPassword();
  const list = Array.isArray(posts) ? posts : [];
  const nextCategories = sanitizeCategories(categories, list);

  let pendingBytes = 0;
  let totalUploadSteps = 0;
  for (const post of list) {
    const imgs = Array.isArray(post?.images) && post.images.length > 0
      ? post.images
      : post?.coverImage
        ? [{ id: `${post.id}-cover`, image: post.coverImage }]
        : [];
    for (const imgEntry of imgs) {
      const src = String(imgEntry?.image || '');
      if (src.startsWith('data:')) {
        pendingBytes += src.length;
        totalUploadSteps += 1;
      }
    }
  }
  const allowDeferredDataUrl = pendingBytes <= 2.8 * 1024 * 1024;

  const preparedPosts = [];
  let uploadCounter = 0;

  for (let pIdx = 0; pIdx < list.length; pIdx += 1) {
    const post = list[pIdx];
    if (!post || !String(post.title || '').trim()) continue;
    const rawImages =
      Array.isArray(post.images) && post.images.length > 0
        ? post.images
        : [{
            id: post.coverImageId || `${post.id || 'blog'}-cover`,
            image: String(post.coverImage || '/hero/hero-1-wide.webp').trim(),
            label: 'Cover Image',
            title: 'Cover Image',
            caption: '',
            alt: post.imageAlt || post.title,
          }];

    const uploadedImages = [];
    for (let iIdx = 0; iIdx < rawImages.length; iIdx += 1) {
      const entry = rawImages[iIdx];
      let finalUrl = String(entry?.image || '').trim();
      if (!finalUrl) continue;

      if (finalUrl.startsWith('data:')) {
        uploadCounter += 1;
        onProgress?.({
          current: uploadCounter,
          total: totalUploadSteps,
          label: entry?.title || entry?.label || `${post.title} Photo ${uploadCounter}`,
        });
        const pickedFile = imageFilesMap[entry.id] || (iIdx === 0 ? imageFilesMap[post.id] : null);
        finalUrl = await uploadProjectFile({
          fileOrDataUrl: pickedFile || finalUrl,
          id: `blog-${entry.id || `${post.id}-${iIdx}-${Date.now()}`}`,
          password: adminPassword,
          fileName: pickedFile?.name || `${post.slug || post.id || 'blog'}-${iIdx + 1}.webp`,
          allowDeferredDataUrl,
        });
      }

      uploadedImages.push({
        id: entry.id || `${post.id}-img-${iIdx + 1}`,
        image: finalUrl,
        label: String(entry.label || entry.title || '').trim(),
        title: String(entry.title || entry.label || '').trim(),
        caption: String(entry.caption || '').trim(),
        alt: String(entry.alt || post.imageAlt || post.title).trim(),
      });
    }

    const coverEntry = uploadedImages[0] || {
      id: `${post.id}-cover`,
      image: '/hero/hero-1-wide.webp',
      alt: post.title,
    };

    preparedPosts.push(
      normalizeBlogPostRecord(
        {
          ...post,
          coverImage: coverEntry.image,
          coverImageId: coverEntry.id,
          images: uploadedImages,
        },
        pIdx
      )
    );
  }

  const payload = {
    categories: nextCategories,
    posts: preparedPosts.filter(Boolean),
  };

  const res = await fetch('/api/blogs', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-password': adminPassword,
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    throw new Error('ADMIN_UNAUTHORIZED');
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    const err = new Error(errBody?.error || 'Failed to save blogs to backend storage.');
    if (errBody?.code) err.code = errBody.code;
    throw err;
  }

  const data = await res.json();
  const savedAll = normalizeBlogState(
    {
      categories: data?.categories || nextCategories,
      posts: Array.isArray(data?.posts) ? data.posts : preparedPosts,
    },
    { includeDrafts: true }
  );

  writeBlogsCache(savedAll);
  notifyBlogsUpdated();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('efive-blogs-updated', { detail: savedAll }));
  }

  return {
    ...savedAll,
    cloudConfigured: Boolean(data?.cloudConfigured),
    githubConfigured: Boolean(data?.githubConfigured),
    githubSynced: Boolean(data?.githubSynced),
    githubCommitSha: data?.githubCommitSha || '',
    githubCommitUrl: data?.githubCommitUrl || '',
    githubError: data?.githubError || '',
    deployHookConfigured: Boolean(data?.deployHookConfigured),
    vercelDeployTriggered: Boolean(data?.vercelDeployTriggered),
    savedLocalOnly: Boolean(data?.savedLocalOnly),
  };
}
