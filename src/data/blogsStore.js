// =====================================================
// EFIVE STUDIO — blogsStore.js
// Blog Categories, Articles State & Vercel Cloud Sync
// =====================================================

import { BLOG_CATEGORIES, BLOG_POSTS } from './blogData.js';
import { getStoredAdminPassword, uploadProjectFile } from './latestProjectsStore.js';

const BLOGS_CACHE_KEY = 'efive_studio_blogs_cache_v1';

export const DEFAULT_BLOG_CATEGORIES = BLOG_CATEGORIES.filter((cat) => cat !== 'All');
export const DEFAULT_BLOG_POSTS = BLOG_POSTS;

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

function normalizeBlogState(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const posts = Array.isArray(obj.posts) && obj.posts.length > 0 ? obj.posts : DEFAULT_BLOG_POSTS;
  const categories = sanitizeCategories(obj.categories, posts);
  return { categories, posts };
}

export function readBlogsCacheSync() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BLOGS_CACHE_KEY);
    if (!raw) return null;
    return normalizeBlogState(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeBlogsCache(state) {
  try {
    window.localStorage.setItem(BLOGS_CACHE_KEY, JSON.stringify(normalizeBlogState(state)));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadBlogsState(onFastReady) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { categories: DEFAULT_BLOG_CATEGORIES, posts: DEFAULT_BLOG_POSTS };
  }

  const cached = readBlogsCacheSync();
  if (cached && typeof onFastReady === 'function') {
    onFastReady(cached);
  }

  try {
    const res = await fetch(`/api/blogs?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.initialized && Array.isArray(data?.posts) && data.posts.length > 0) {
        const synced = normalizeBlogState({
          categories: data.categories,
          posts: data.posts,
        });
        writeBlogsCache(synced);
        return synced;
      }
    }
  } catch {
    // fallback cleanly to static json, cache, or default blogs
  }

  try {
    const staticRes = await fetch('/blogs.json', { cache: 'no-store' });
    if (staticRes.ok) {
      const staticData = await staticRes.json();
      if (Array.isArray(staticData?.posts) && staticData.posts.length > 0) {
        const normalizedStatic = normalizeBlogState(staticData);
        writeBlogsCache(normalizedStatic);
        return normalizedStatic;
      }
    }
  } catch {
    // ignore static fallback errors
  }

  const fallback = cached || {
    categories: DEFAULT_BLOG_CATEGORIES,
    posts: DEFAULT_BLOG_POSTS,
  };
  writeBlogsCache(fallback);
  return fallback;
}

export async function saveCloudBlogs({ categories, posts, imageFilesMap = {} }, passwordOverride) {
  const adminPassword = passwordOverride || getStoredAdminPassword();
  const nextCategories = sanitizeCategories(categories, posts);
  const preparedPosts = [];

  for (const post of Array.isArray(posts) ? posts : []) {
    if (!post || !String(post.title || '').trim()) continue;
    let coverImage = String(post.coverImage || '/hero/hero-1-wide.webp').trim();
    if (coverImage.startsWith('data:')) {
      const pickedFile = imageFilesMap[post.id];
      coverImage = await uploadProjectFile({
        fileOrDataUrl: pickedFile || coverImage,
        id: `blog-${post.id || 'post'}-${Date.now()}`,
        password: adminPassword,
        fileName: pickedFile?.name || `${post.id || 'blog'}-cover.webp`,
      });
    }
    preparedPosts.push({
      ...post,
      coverImage,
    });
  }

  const payload = {
    categories: nextCategories,
    posts: preparedPosts,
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
    const errMsg = errBody?.error || 'Failed to save blogs to cloud.';
    if (/BLOB_READ_WRITE_TOKEN/i.test(errMsg)) {
      writeBlogsCache(payload);
      return {
        ...payload,
        cloudConfigured: false,
        savedLocalOnly: true,
      };
    }
    throw new Error(errMsg);
  }

  const data = await res.json();
  const saved = normalizeBlogState({
    categories: data?.categories || nextCategories,
    posts: Array.isArray(data?.posts) ? data.posts : preparedPosts,
  });
  writeBlogsCache(saved);
  return {
    ...saved,
    cloudConfigured: Boolean(data?.cloudConfigured),
    githubSynced: Boolean(data?.githubSynced),
  };
}
