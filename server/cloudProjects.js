import fs from 'node:fs/promises';
import path from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';

export const SITE_BASE_URL = 'https://www.efivestudio.in';
export const DEFAULT_INDEXNOW_KEY = 'efivestudio2026indexnow89';

export const INDEX_BLOB_PATH = 'latest-projects.json';
export const SHOWCASE_BLOB_PATH = 'showcase-projects.json';
export const SERVICE_IMAGES_BLOB_PATH = 'service-images.json';
export const BLOGS_BLOB_PATH = 'studio-blogs.json';
export const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AbhimanyuE5';

const PUBLIC_EDGE_CACHE_HEADER = 'public, max-age=15, s-maxage=60, stale-while-revalidate=3600';
const NO_STORE_CACHE_HEADER = 'no-store, no-cache, must-revalidate';
const PUBLIC_CLOUD_MEMORY_TTL_MS = 5000;
const cloudMemoryCache = new Map();

function readMemoryCache(key) {
  const entry = cloudMemoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > PUBLIC_CLOUD_MEMORY_TTL_MS) {
    cloudMemoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function writeMemoryCache(key, value) {
  cloudMemoryCache.set(key, { at: Date.now(), value });
}

function clearMemoryCache(key) {
  if (key) cloudMemoryCache.delete(key);
  else cloudMemoryCache.clear();
}

const DEFAULT_BLOG_CATEGORIES_SERVER = [
  'Architecture',
  'Interior Design',
  'Vastu',
  'Planning & BOQ',
];

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export function getBlobToken(overrideToken) {
  return overrideToken || process.env.BLOB_READ_WRITE_TOKEN || '';
}

export function getAdminPassword(overridePassword) {
  return overridePassword || process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
}

export function isAdminAuthorized(req, expectedPassword) {
  const headerVal = req.headers?.['x-admin-password'];
  const provided = Array.isArray(headerVal) ? headerVal[0] : String(headerVal || '');
  const expected = String(getAdminPassword(expectedPassword) || '');
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function sanitizeId(rawId) {
  const cleaned = String(rawId || `proj-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || `proj-${Date.now()}`;
}

export function inferImageExtension(contentType, fallbackName = '') {
  const normalizedType = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (MIME_TO_EXT[normalizedType]) {
    return {
      ext: MIME_TO_EXT[normalizedType],
      contentType: normalizedType === 'image/jpg' ? 'image/jpeg' : normalizedType,
    };
  }
  const match = String(fallbackName || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  if (match && EXT_TO_MIME[match[1]]) {
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    return { ext, contentType: EXT_TO_MIME[match[1]] };
  }
  const err = new Error('Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are allowed.');
  err.statusCode = 400;
  err.code = 'INVALID_IMAGE_FORMAT';
  throw err;
}

export function validateImageUploadInput(contentType, fallbackName = '', byteLength = 0) {
  const normalizedType = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (normalizedType && normalizedType !== 'application/octet-stream' && !ALLOWED_IMAGE_MIMES.has(normalizedType)) {
    const err = new Error('Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are allowed.');
    err.statusCode = 400;
    err.code = 'INVALID_IMAGE_FORMAT';
    throw err;
  }
  if (byteLength > MAX_UPLOAD_BYTES) {
    const err = new Error('Image exceeds the maximum allowed 15 MB size limit.');
    err.statusCode = 413;
    err.code = 'IMAGE_TOO_LARGE';
    throw err;
  }
  return inferImageExtension(normalizedType === 'application/octet-stream' ? '' : normalizedType, fallbackName);
}

export function buildBlobPathname(rawId, contentType, fallbackName = '') {
  const safeId = sanitizeId(rawId);
  const { ext, contentType: mime } = inferImageExtension(contentType, fallbackName);
  return {
    pathname: `projects/${safeId}.${ext}`,
    filename: `${safeId}.${ext}`,
    contentType: mime,
  };
}

export function parseDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) {
    const err = new Error('Invalid image data URL');
    err.statusCode = 400;
    throw err;
  }
  const rawType = match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(rawType)) {
    const err = new Error('Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are allowed.');
    err.statusCode = 400;
    err.code = 'INVALID_IMAGE_FORMAT';
    throw err;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > MAX_UPLOAD_BYTES) {
    const err = new Error('Image exceeds maximum upload limit.');
    err.statusCode = 413;
    err.code = 'IMAGE_TOO_LARGE';
    throw err;
  }
  const { ext, contentType } = inferImageExtension(rawType);
  return { buffer, contentType, ext };
}

export function normalizeProjectsList(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const normalized = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || typeof item !== 'object') continue;
    if (item.isSample) continue;
    const image = String(item.image || '').trim();
    if (!image) continue;
    if (seen.has(image)) continue;
    seen.add(image);

    normalized.push({
      id: sanitizeId(item.id || `proj-${i + 1}`),
      title: String(item.title || `Latest Project ${String(normalized.length + 1).padStart(2, '0')}`),
      image,
      isSample: false,
    });
  }

  return normalized;
}

export function slugifyProjectText(input = '') {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function parseProjectTimestampMs(value) {
  if (!value) return 0;
  const ms = Date.parse(String(value));
  return Number.isFinite(ms) ? ms : 0;
}

const LEGACY_CHRONO_BASE_MS = Date.UTC(2026, 11, 1, 12, 0, 0);

/**
 * Sorts published projects newest-first by original `publishedAt` and dynamically computes
 * 1-based 2-digit display numbers (`Project 01`, `Project 02`, ...), leaving drafts unnumbered cleanly.
 */
export function applyDynamicShowcaseOrder(items = []) {
  if (!Array.isArray(items)) return [];
  const indexed = items.map((proj, idx) => ({ proj, idx })).filter((x) => x.proj);
  const published = indexed
    .filter((x) => x.proj.status !== 'draft')
    .sort((a, b) => {
      const bMs = parseProjectTimestampMs(b.proj.publishedAt || b.proj.createdAt);
      const aMs = parseProjectTimestampMs(a.proj.publishedAt || a.proj.createdAt);
      if (bMs !== aMs) return bMs - aMs;
      return a.idx - b.idx;
    })
    .map((x, sortedIdx) => {
      const displayNumber = String(sortedIdx + 1).padStart(2, '0');
      const displayCode = `Project ${displayNumber}`;
      return {
        ...x.proj,
        displayNumber,
        displayCode,
        isLatest: sortedIdx === 0,
        projectNumber: displayCode,
        code: displayCode,
      };
    });

  const drafts = indexed
    .filter((x) => x.proj.status === 'draft')
    .sort((a, b) => {
      const bMs = parseProjectTimestampMs(b.proj.updatedAt || b.proj.createdAt);
      const aMs = parseProjectTimestampMs(a.proj.updatedAt || a.proj.createdAt);
      if (bMs !== aMs) return bMs - aMs;
      return a.idx - b.idx;
    })
    .map((x) => ({
      ...x.proj,
      displayNumber: '',
      displayCode: x.proj.projectName || 'Draft',
      isLatest: false,
      projectNumber: x.proj.projectName || 'Draft',
      code: x.proj.projectName || 'Draft',
    }));

  return [...published, ...drafts];
}

export function normalizeShowcaseList(items) {
  if (!Array.isArray(items)) return [];
  const normalized = [];
  const usedSlugs = new Set();

  for (let i = 0; i < items.length; i += 1) {
    const project = items[i];
    if (!project || typeof project !== 'object') continue;
    const rawImages = Array.isArray(project.images) ? project.images : [];
    const seen = new Set();
    let images = [];

    const legacyFallbackIso = new Date(LEGACY_CHRONO_BASE_MS - i * 60000).toISOString();
    const projectTitle = String(
      project.projectTitle || project.subtitle || 'Architecture & Interior Design'
    ).trim();
    const projectName = String(
      project.projectName || projectTitle || project.code || 'Architectural Commission'
    ).trim();
    const projectNumber = String(project.projectNumber || project.code || '').trim();

    for (let j = 0; j < rawImages.length; j += 1) {
      const entry = rawImages[j];
      const imageUrl = typeof entry === 'string' ? entry.trim() : String(entry?.image || '').trim();
      if (!imageUrl || seen.has(imageUrl)) continue;
      seen.add(imageUrl);
      const label = String(entry?.label || entry?.title || '').trim();
      const title = String(entry?.title || entry?.label || '').trim();
      const caption = String(entry?.caption || '').trim();
      const alt = String(
        entry?.alt ||
          [projectName || projectTitle, title || label || `View ${images.length + 1}`, 'by Efive Studio']
            .filter(Boolean)
            .join(' — ')
      ).trim();
      images.push({
        id: sanitizeId(entry?.id || `sc-img-${i + 1}-${j + 1}`),
        image: imageUrl,
        label,
        ...(title ? { title } : {}),
        ...(caption ? { caption } : {}),
        ...(alt ? { alt } : {}),
      });
    }

    if (images.length === 0) continue;

    // Ensure selected cover image sits first when coverImageId / coverImage matches a gallery item
    const requestedCoverId = String(project.coverImageId || '').trim();
    const requestedCoverUrl = String(project.coverImage || '').trim();
    if (requestedCoverId || requestedCoverUrl) {
      const coverIdx = images.findIndex(
        (img) =>
          (requestedCoverId && img.id === requestedCoverId) ||
          (requestedCoverUrl && img.image === requestedCoverUrl)
      );
      if (coverIdx > 0) {
        const reordered = [...images];
        const [picked] = reordered.splice(coverIdx, 1);
        reordered.unshift(picked);
        images = reordered;
      }
    }

    const coverEntry = images[0];
    const baseSlug =
      slugifyProjectText(project.slug) ||
      slugifyProjectText(projectName || projectTitle) ||
      slugifyProjectText(project.id) ||
      `project-${normalized.length + 1}`;
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(slug);

    const status = String(project.status || '').toLowerCase() === 'draft' ? 'draft' : 'published';
    const description = String(project.description || '').trim();
    const seoTitle = String(project.seoTitle || '').trim();
    const metaDescription = String(project.metaDescription || '').trim();
    const imageAlt = String(project.imageAlt || coverEntry.alt || '').trim();
    const nowIso = new Date().toISOString();
    const createdAt = String(project.createdAt || legacyFallbackIso);
    const updatedAt = String(project.updatedAt || nowIso);
    const publishedAt =
      status === 'published'
        ? String(project.publishedAt || project.createdAt || legacyFallbackIso)
        : String(project.publishedAt || '');

    normalized.push({
      id: sanitizeId(project.id || `sc-proj-${i + 1}`),
      code: projectNumber || projectName,
      projectNumber: projectNumber || projectName,
      projectName,
      projectTitle,
      subtitle: projectTitle,
      slug,
      description,
      location: String(project.location || '').trim(),
      size: String(project.size || '').trim(),
      projectType: String(project.projectType || '').trim(),
      category: String(project.category || '').trim(),
      scope: String(project.scope || '').trim(),
      coverImage: coverEntry.image,
      coverImageId: coverEntry.id,
      seoTitle,
      metaDescription,
      imageAlt,
      status,
      createdAt,
      updatedAt,
      ...(publishedAt ? { publishedAt } : {}),
      images,
    });
  }

  return applyDynamicShowcaseOrder(normalized);
}

export function normalizeServiceImagesMap(input) {
  const obj = input && typeof input === 'object' ? input : {};
  return {
    architecture: String(obj.architecture || '').trim(),
    interiors: String(obj.interiors || '').trim(),
    vastu: String(obj.vastu || '').trim(),
  };
}

export async function readCloudJson(blobPath, normalizer, tokenOverride, options = {}) {
  const { bypassCache = false } = options || {};
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { projects: [], initialized: false, cloudConfigured: false };
  }

  if (!bypassCache) {
    const cached = readMemoryCache(blobPath);
    if (cached) return cached;
  }

  try {
    const result = await get(blobPath, {
      access: 'public',
      useCache: !bypassCache,
      token,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return { projects: [], initialized: false, cloudConfigured: true };
    }

    const rawText = await new Response(result.stream).text();
    const parsed = JSON.parse(rawText);
    const payload = {
      projects: normalizer(parsed),
      initialized: true,
      cloudConfigured: true,
    };
    if (!bypassCache) writeMemoryCache(blobPath, payload);
    return payload;
  } catch (err) {
    if (err?.name === 'BlobNotFoundError') {
      return { projects: [], initialized: false, cloudConfigured: true };
    }
    throw err;
  }
}

export async function writeCloudJson(blobPath, items, normalizer, tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  const normalized = normalizer(items);
  const blob = await put(blobPath, JSON.stringify(normalized, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 15,
    token,
  });
  clearMemoryCache(blobPath);
  return { projects: normalized, blob };
}

export function readCloudProjects(tokenOverride, options) {
  return readCloudJson(INDEX_BLOB_PATH, normalizeProjectsList, tokenOverride, options);
}

export function writeCloudProjects(projects, tokenOverride) {
  return writeCloudJson(INDEX_BLOB_PATH, projects, normalizeProjectsList, tokenOverride);
}

export function readCloudShowcaseProjects(tokenOverride, options) {
  return readCloudJson(SHOWCASE_BLOB_PATH, normalizeShowcaseList, tokenOverride, options);
}

export function writeCloudShowcaseProjects(projects, tokenOverride) {
  return writeCloudJson(SHOWCASE_BLOB_PATH, projects, normalizeShowcaseList, tokenOverride);
}

export async function readCloudServiceImages(tokenOverride, options = {}) {
  const { bypassCache = false } = options || {};
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { images: null, initialized: false, cloudConfigured: false };
  }

  if (!bypassCache) {
    const cached = readMemoryCache(SERVICE_IMAGES_BLOB_PATH);
    if (cached) return cached;
  }

  try {
    const result = await get(SERVICE_IMAGES_BLOB_PATH, {
      access: 'public',
      useCache: !bypassCache,
      token,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return { images: null, initialized: false, cloudConfigured: true };
    }

    const rawText = await new Response(result.stream).text();
    const parsed = normalizeServiceImagesMap(JSON.parse(rawText));
    const hasAny = Boolean(parsed.architecture || parsed.interiors || parsed.vastu);
    const payload = {
      images: parsed,
      initialized: hasAny,
      cloudConfigured: true,
    };
    if (!bypassCache) writeMemoryCache(SERVICE_IMAGES_BLOB_PATH, payload);
    return payload;
  } catch (err) {
    if (err?.name === 'BlobNotFoundError') {
      return { images: null, initialized: false, cloudConfigured: true };
    }
    throw err;
  }
}

export async function writeCloudServiceImages(imagesMap, tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  const normalized = normalizeServiceImagesMap(imagesMap);
  const blob = await put(SERVICE_IMAGES_BLOB_PATH, JSON.stringify(normalized, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    token,
  });
  clearMemoryCache(SERVICE_IMAGES_BLOB_PATH);
  return { images: normalized, blob };
}

export async function handleServiceImagesRequest({ req, res, expectedPassword }) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const isAdmin = isAdminAuthorized(req, expectedPassword);
      const result = await readCloudServiceImages(undefined, { bypassCache: isAdmin });
      const cacheHeader = isAdmin ? NO_STORE_CACHE_HEADER : PUBLIC_EDGE_CACHE_HEADER;
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.setHeader('Cache-Control', cacheHeader);
        res.end();
        return;
      }
      sendJson(res, 200, result, cacheHeader);
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      if (!isAdminAuthorized(req, expectedPassword)) {
        sendJson(res, 401, { error: 'Unauthorized admin request' });
        return;
      }
      const body = await readRequestJson(req);
      if (!body || !body.images || typeof body.images !== 'object') {
        sendJson(res, 400, { error: 'Invalid service images payload' });
        return;
      }
      const saved = await writeCloudServiceImages(body.images);
      sendJson(res, 200, {
        images: saved.images,
        initialized: true,
        cloudConfigured: true,
      });
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Cloud storage error' });
  }
}

export function normalizeBlogsPayload(input) {
  const obj = input && typeof input === 'object' ? input : {};
  const rawCategories = Array.isArray(obj.categories) ? obj.categories : DEFAULT_BLOG_CATEGORIES_SERVER;
  const rawPosts = Array.isArray(obj.posts) ? obj.posts : [];

  const categorySeen = new Set();
  const categories = [];
  for (const cat of rawCategories) {
    const clean = String(cat || '').trim();
    if (!clean || clean.toLowerCase() === 'all') continue;
    const key = clean.toLowerCase();
    if (categorySeen.has(key)) continue;
    categorySeen.add(key);
    categories.push(clean);
  }

  const postSeenIds = new Set();
  const posts = [];
  for (let i = 0; i < rawPosts.length; i += 1) {
    const raw = rawPosts[i];
    if (!raw || typeof raw !== 'object') continue;
    const title = String(raw.title || '').trim();
    if (!title) continue;
    const id = sanitizeId(raw.id || `blog-${Date.now()}-${i}`);
    if (postSeenIds.has(id)) continue;
    postSeenIds.add(id);

    const category = String(raw.category || categories[0] || 'Architecture').trim() || 'Architecture';
    if (!categorySeen.has(category.toLowerCase())) {
      categorySeen.add(category.toLowerCase());
      categories.push(category);
    }

    const sections = Array.isArray(raw.sections)
      ? raw.sections
          .map((sec) => ({
            heading: String(sec?.heading || '').trim(),
            body: String(sec?.body || '').trim(),
          }))
          .filter((sec) => sec.heading || sec.body)
      : [];

    const highlights = Array.isArray(raw.highlights)
      ? raw.highlights.map((item) => String(item || '').trim()).filter(Boolean)
      : [];

    const rawImages = Array.isArray(raw.images) ? raw.images : [];
    const seenImgUrls = new Set();
    let images = [];
    for (let j = 0; j < rawImages.length; j += 1) {
      const entry = rawImages[j];
      const imgUrl = typeof entry === 'string' ? entry.trim() : String(entry?.image || '').trim();
      if (!imgUrl || seenImgUrls.has(imgUrl)) continue;
      seenImgUrls.add(imgUrl);
      const label = String(entry?.label || entry?.title || '').trim();
      const title = String(entry?.title || entry?.label || '').trim();
      const caption = String(entry?.caption || '').trim();
      const alt = String(entry?.alt || '').trim();
      images.push({
        id: sanitizeId(entry?.id || `${id}-img-${j + 1}`),
        image: imgUrl,
        ...(label ? { label } : {}),
        ...(title ? { title } : {}),
        ...(caption ? { caption } : {}),
        ...(alt ? { alt } : {}),
      });
    }

    const explicitCover = String(raw.coverImage || '').trim();
    if (explicitCover && images.length === 0) {
      images = [
        {
          id: sanitizeId(raw.coverImageId || `${id}-cover`),
          image: explicitCover,
          label: 'Cover Image',
          title: 'Cover Image',
          alt: String(raw.imageAlt || title).trim(),
        },
      ];
    } else if (images.length === 0) {
      images = [
        {
          id: `${id}-cover`,
          image: '/hero/hero-1-wide.webp',
          label: 'Cover Image',
          title: 'Cover Image',
          alt: title,
        },
      ];
    } else if (raw.coverImageId || explicitCover) {
      const coverIdx = images.findIndex(
        (img) =>
          (raw.coverImageId && img.id === raw.coverImageId) ||
          (explicitCover && img.image === explicitCover)
      );
      if (coverIdx > 0) {
        const copy = [...images];
        const [picked] = copy.splice(coverIdx, 1);
        copy.unshift(picked);
        images = copy;
      }
    }

    const coverEntry = images[0];
    const slug =
      slugifyProjectText(raw.slug) ||
      slugifyProjectText(id) ||
      slugifyProjectText(title) ||
      id;
    const status = String(raw.status || '').toLowerCase() === 'draft' ? 'draft' : 'published';
    const nowIso = new Date().toISOString();
    const createdAt = String(raw.createdAt || nowIso);
    const updatedAt = String(raw.updatedAt || nowIso);
    const publishedAt =
      status === 'published'
        ? String(raw.publishedAt || raw.createdAt || nowIso)
        : String(raw.publishedAt || '');

    posts.push({
      id,
      slug,
      status,
      category,
      title,
      excerpt: String(raw.excerpt || '').trim(),
      description: String(raw.description || '').trim(),
      tip: String(raw.tip || '').trim(),
      coverImage: coverEntry.image,
      coverImageId: coverEntry.id,
      seoTitle: String(raw.seoTitle || '').trim(),
      metaDescription: String(raw.metaDescription || '').trim(),
      imageAlt: String(raw.imageAlt || coverEntry.alt || title).trim(),
      author: String(raw.author || 'EFive Studio Desk').trim(),
      authorRole: String(raw.authorRole || 'Architecture & Interiors').trim(),
      date: String(raw.date || '').trim(),
      readTime: String(raw.readTime || '3 min read').trim(),
      createdAt,
      updatedAt,
      ...(publishedAt ? { publishedAt } : {}),
      highlights,
      sections,
      images,
    });
  }

  return {
    categories: categories.length > 0 ? categories : [...DEFAULT_BLOG_CATEGORIES_SERVER],
    posts,
  };
}

export async function readCloudBlogs(tokenOverride, options = {}) {
  const { bypassCache = false } = options || {};
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { categories: DEFAULT_BLOG_CATEGORIES_SERVER, posts: [], initialized: false, cloudConfigured: false };
  }

  if (!bypassCache) {
    const cached = readMemoryCache(BLOGS_BLOB_PATH);
    if (cached) return cached;
  }

  try {
    const result = await get(BLOGS_BLOB_PATH, {
      access: 'public',
      useCache: !bypassCache,
      token,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return { categories: DEFAULT_BLOG_CATEGORIES_SERVER, posts: [], initialized: false, cloudConfigured: true };
    }

    const rawText = await new Response(result.stream).text();
    const parsed = normalizeBlogsPayload(JSON.parse(rawText));
    const payload = {
      ...parsed,
      initialized: true,
      cloudConfigured: true,
    };
    if (!bypassCache) writeMemoryCache(BLOGS_BLOB_PATH, payload);
    return payload;
  } catch (err) {
    if (err?.name === 'BlobNotFoundError') {
      return { categories: DEFAULT_BLOG_CATEGORIES_SERVER, posts: [], initialized: false, cloudConfigured: true };
    }
    throw err;
  }
}

export async function writeCloudBlogs(payload, tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  const normalized = normalizeBlogsPayload(payload);
  const blob = await put(BLOGS_BLOB_PATH, JSON.stringify(normalized, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    token,
  });
  clearMemoryCache(BLOGS_BLOB_PATH);
  return { ...normalized, blob };
}

const DEFAULT_GITHUB_REPO = 'rishabsingh89/Interior-project';
const DEFAULT_GITHUB_BRANCH = 'main';

export function getGitHubConfig(options = {}) {
  const token = options.githubToken || process.env.GITHUB_TOKEN || '';
  const repo = options.githubRepo || process.env.GITHUB_REPO || DEFAULT_GITHUB_REPO;
  const branch = options.githubBranch || process.env.GITHUB_BRANCH || DEFAULT_GITHUB_BRANCH;
  return {
    token: String(token || '').trim(),
    repo: String(repo || DEFAULT_GITHUB_REPO).trim(),
    branch: String(branch || DEFAULT_GITHUB_BRANCH).trim(),
    configured: Boolean(String(token || '').trim()),
  };
}

export function getDeployHookUrls(options = {}) {
  const raw = options.deployHooks || process.env.VERCEL_DEPLOY_HOOK_URL || '';
  return String(raw)
    .split(',')
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u));
}

export async function triggerVercelDeployHooks(options = {}) {
  const hooks = getDeployHookUrls(options);
  if (hooks.length === 0) {
    return { configured: false, triggeredCount: 0 };
  }

  let triggeredCount = 0;
  await Promise.all(
    hooks.map(async (hookUrl) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(hookUrl, {
          method: 'POST',
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) triggeredCount += 1;
      } catch {
        // Ignore transient webhook errors cleanly
      }
    })
  );

  return { configured: true, triggeredCount };
}

function buildGitHubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'efive-studio-admin',
  };
}

async function mapWithConcurrency(items, worker, limit = 4) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, Math.max(1, items.length)) }, () => next())
  );
  return results;
}

/**
 * Commits one or more text/binary files in a single atomic GitHub commit on the target branch
 * using the Git Data API, triggering connected Vercel deployments automatically.
 */
export async function commitFilesToGitHub({
  files = [],
  message = 'Update studio content via Admin Dashboard',
  ...options
} = {}) {
  const gh = getGitHubConfig(options);
  if (!gh.configured) {
    return { attempted: false, synced: false, repo: gh.repo, branch: gh.branch };
  }

  const validFiles = (Array.isArray(files) ? files : []).filter(
    (f) => f && f.path && (typeof f.contentBase64 === 'string' || typeof f.contentUtf8 === 'string' || Buffer.isBuffer(f.buffer))
  );
  if (validFiles.length === 0) {
    return { attempted: false, synced: false, repo: gh.repo, branch: gh.branch };
  }

  const baseApi = `https://api.github.com/repos/${gh.repo}`;
  const headers = buildGitHubHeaders(gh.token);

  const attemptCommit = async () => {
    const refRes = await fetch(`${baseApi}/git/ref/heads/${encodeURIComponent(gh.branch)}`, { headers });
    if (!refRes.ok) {
      throw new Error(`GitHub branch lookup failed (${refRes.status})`);
    }
    const refData = await refRes.json();
    const headCommitSha = refData?.object?.sha;
    if (!headCommitSha) {
      throw new Error('Could not resolve GitHub branch HEAD commit');
    }

    const commitRes = await fetch(`${baseApi}/git/commits/${headCommitSha}`, { headers });
    if (!commitRes.ok) {
      throw new Error(`GitHub commit lookup failed (${commitRes.status})`);
    }
    const commitData = await commitRes.json();
    const baseTreeSha = commitData?.tree?.sha;
    if (!baseTreeSha) {
      throw new Error('Could not resolve base Git tree');
    }

    const createdBlobs = await mapWithConcurrency(
      validFiles,
      async (file) => {
        const cleanPath = String(file.path).replace(/^\/+/, '');
        const base64 =
          typeof file.contentBase64 === 'string'
            ? file.contentBase64
            : Buffer.isBuffer(file.buffer)
              ? file.buffer.toString('base64')
              : Buffer.from(String(file.contentUtf8 || ''), 'utf8').toString('base64');

        const blobRes = await fetch(`${baseApi}/git/blobs`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ content: base64, encoding: 'base64' }),
        });
        if (!blobRes.ok) {
          const errText = await blobRes.text().catch(() => '');
          throw new Error(errText || `GitHub blob upload failed (${blobRes.status})`);
        }
        const blobData = await blobRes.json();
        return {
          path: cleanPath,
          mode: '100644',
          type: 'blob',
          sha: blobData.sha,
        };
      },
      4
    );

    const treeRes = await fetch(`${baseApi}/git/trees`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: createdBlobs,
      }),
    });
    if (!treeRes.ok) {
      const errText = await treeRes.text().catch(() => '');
      throw new Error(errText || `GitHub tree update failed (${treeRes.status})`);
    }
    const treeData = await treeRes.json();

    const newCommitRes = await fetch(`${baseApi}/git/commits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message,
        tree: treeData.sha,
        parents: [headCommitSha],
      }),
    });
    if (!newCommitRes.ok) {
      const errText = await newCommitRes.text().catch(() => '');
      throw new Error(errText || `GitHub commit creation failed (${newCommitRes.status})`);
    }
    const newCommitData = await newCommitRes.json();

    const updateRefRes = await fetch(`${baseApi}/git/refs/heads/${encodeURIComponent(gh.branch)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        sha: newCommitData.sha,
        force: false,
      }),
    });

    if (!updateRefRes.ok) {
      const errText = await updateRefRes.text().catch(() => '');
      const conflictErr = new Error(errText || `GitHub ref update failed (${updateRefRes.status})`);
      conflictErr.status = updateRefRes.status;
      throw conflictErr;
    }

    return {
      attempted: true,
      synced: true,
      repo: gh.repo,
      branch: gh.branch,
      commitSha: newCommitData.sha,
      commitUrl: `https://github.com/${gh.repo}/commit/${newCommitData.sha}`,
    };
  };

  try {
    try {
      return await attemptCommit();
    } catch (firstErr) {
      if (firstErr?.status === 422 || firstErr?.status === 409) {
        return await attemptCommit();
      }
      throw firstErr;
    }
  } catch (err) {
    return {
      attempted: true,
      synced: false,
      repo: gh.repo,
      branch: gh.branch,
      error: err?.message || 'GitHub sync failed',
    };
  }
}

async function fetchExistingPublicProjectPaths(gh) {
  if (!gh?.configured) return new Set();
  try {
    const baseApi = `https://api.github.com/repos/${gh.repo}`;
    const headers = buildGitHubHeaders(gh.token);
    const treeRes = await fetch(
      `${baseApi}/git/trees/${encodeURIComponent(gh.branch)}:public/projects`,
      { headers }
    );
    if (!treeRes.ok) return new Set();
    const data = await treeRes.json();
    const paths = new Set();
    for (const item of Array.isArray(data?.tree) ? data.tree : []) {
      if (item?.type === 'blob' && item?.path) {
        paths.add(`public/projects/${item.path}`);
      }
    }
    return paths;
  } catch {
    return new Set();
  }
}

async function fetchBinaryFromUrl(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function syncBlogsCollection({
  rawPayload = {},
  writeCloudFn,
  localDiskSyncFn,
  blobTokenOverride,
  githubOptions = {},
} = {}) {
  const blobToken = getBlobToken(blobTokenOverride);
  const gh = getGitHubConfig(githubOptions);
  const normalizedInput = normalizeBlogsPayload(rawPayload);

  const previewMap = {};
  const stagedBinaryMap = new Map();
  const remoteFetchCandidates = new Map();

  const resolveBlogImage = async (rawImage, entryId, fallbackTitle) => {
    const str = String(rawImage || '').trim();
    if (!str) return null;

    if (str.startsWith('data:')) {
      const parsed = parseDataUrl(str);
      const { pathname, contentType } = buildBlobPathname(entryId, parsed.contentType, fallbackTitle);
      const publicUrl = `/${pathname}`;
      const repoPath = `public/${pathname}`;
      stagedBinaryMap.set(repoPath, { buffer: parsed.buffer, publicUrl });

      if (blobToken) {
        const uploaded = await uploadImageBufferToCloud({
          id: entryId,
          buffer: parsed.buffer,
          contentType,
          fileName: fallbackTitle,
          tokenOverride: blobToken,
        });
        return { runtimeUrl: uploaded.url, diskUrl: publicUrl };
      }

      previewMap[entryId] = str;
      return { runtimeUrl: publicUrl, diskUrl: publicUrl };
    }

    const extractedRel = extractProjectPublicPathname(str);
    if (extractedRel && /^https?:\/\//i.test(str)) {
      const publicUrl = `/${extractedRel}`;
      const repoPath = `public/${extractedRel}`;
      remoteFetchCandidates.set(repoPath, { fetchUrl: str, publicUrl });
      return { runtimeUrl: str, diskUrl: publicUrl };
    }

    return { runtimeUrl: str, diskUrl: str };
  };

  const runtimePosts = [];
  const diskPosts = [];

  for (const post of normalizedInput.posts) {
    const runtimeImages = [];
    const diskImages = [];
    for (let idx = 0; idx < post.images.length; idx += 1) {
      const imgEntry = post.images[idx];
      const entryId = sanitizeId(imgEntry?.id || `${post.id}-img-${idx + 1}`);
      const resolved = await resolveBlogImage(imgEntry?.image, entryId, imgEntry?.title || post.title);
      if (!resolved) continue;
      const meta = {
        id: entryId,
        label: String(imgEntry?.label || imgEntry?.title || '').trim(),
        title: String(imgEntry?.title || imgEntry?.label || '').trim(),
        caption: String(imgEntry?.caption || '').trim(),
        alt: String(imgEntry?.alt || post.title).trim(),
      };
      runtimeImages.push({ ...meta, image: resolved.runtimeUrl });
      diskImages.push({ ...meta, image: resolved.diskUrl });
    }

    const resolvedCoverRuntime = runtimeImages[0]?.image || post.coverImage;
    const resolvedCoverDisk = diskImages[0]?.image || post.coverImage;
    runtimePosts.push({
      ...post,
      coverImage: resolvedCoverRuntime,
      coverImageId: runtimeImages[0]?.id || post.coverImageId,
      images: runtimeImages,
    });
    diskPosts.push({
      ...post,
      coverImage: resolvedCoverDisk,
      coverImageId: diskImages[0]?.id || post.coverImageId,
      images: diskImages,
    });
  }

  const runtimePayload = normalizeBlogsPayload({
    categories: normalizedInput.categories,
    posts: runtimePosts,
  });
  const diskPayload = normalizeBlogsPayload({
    categories: normalizedInput.categories,
    posts: diskPosts,
  });

  let savedCloud = runtimePayload;
  if (blobToken && typeof writeCloudFn === 'function') {
    const saved = await writeCloudFn(runtimePayload, blobToken);
    savedCloud = { categories: saved.categories, posts: saved.posts };
  }

  if (typeof localDiskSyncFn === 'function') {
    await localDiskSyncFn({
      diskPayload,
      stagedFiles: Array.from(stagedBinaryMap.entries()).map(([repoPath, val]) => ({
        repoPath,
        buffer: val.buffer,
      })),
    });
  }

  let githubResult = { attempted: false, synced: false, repo: gh.repo, branch: gh.branch };
  let deployHooksResult = { configured: getDeployHookUrls(githubOptions).length > 0, triggeredCount: 0 };

  if (gh.configured) {
    const existingTreePaths = await fetchExistingPublicProjectPaths(gh);
    const filesToCommit = [];

    for (const [repoPath, entry] of stagedBinaryMap.entries()) {
      filesToCommit.push({ path: repoPath, buffer: entry.buffer });
    }

    const missingRemoteEntries = Array.from(remoteFetchCandidates.entries()).filter(
      ([repoPath]) => !stagedBinaryMap.has(repoPath) && !existingTreePaths.has(repoPath)
    );

    if (missingRemoteEntries.length > 0) {
      await mapWithConcurrency(
        missingRemoteEntries,
        async ([repoPath, candidate]) => {
          const buf = await fetchBinaryFromUrl(candidate.fetchUrl);
          if (buf && buf.length > 0) {
            filesToCommit.push({ path: repoPath, buffer: buf });
            existingTreePaths.add(repoPath);
          }
        },
        3
      );
    }

    const safeDiskPosts = diskPayload.posts.map((post, pIdx) => {
      const safeImgs = post.images.map((img, iIdx) => {
        const rel = extractProjectPublicPathname(img.image);
        if (rel && !stagedBinaryMap.has(`public/${rel}`) && !existingTreePaths.has(`public/${rel}`)) {
          return { ...img, image: runtimePayload.posts[pIdx]?.images?.[iIdx]?.image || img.image };
        }
        return img;
      });
      return {
        ...post,
        coverImage: safeImgs[0]?.image || post.coverImage,
        images: safeImgs,
      };
    });

    const safeDiskPayload = {
      categories: diskPayload.categories,
      posts: safeDiskPosts,
    };

    filesToCommit.push({
      path: 'public/blogs.json',
      contentUtf8: `${JSON.stringify(safeDiskPayload, null, 2)}\n`,
    });

    githubResult = await commitFilesToGitHub({
      ...githubOptions,
      message: 'Update studio blogs via Admin Dashboard',
      files: filesToCommit,
    });

    if (githubResult.synced) {
      deployHooksResult = await triggerVercelDeployHooks(githubOptions);
    }
  }

  const finalPosts = blobToken ? savedCloud.posts : diskPayload.posts;
  const pingUrls = [
    `${SITE_BASE_URL}/`,
    `${SITE_BASE_URL}/blogs`,
    ...finalPosts
      .filter((p) => p?.status !== 'draft' && (p?.slug || p?.id))
      .map((p) => `${SITE_BASE_URL}/blogs/${encodeURIComponent(p.slug || p.id)}`),
  ];
  void pingIndexNow(pingUrls);

  return {
    categories: blobToken ? savedCloud.categories : diskPayload.categories,
    posts: finalPosts,
    previewMap,
    initialized: true,
    cloudConfigured: Boolean(blobToken),
    githubConfigured: gh.configured,
    githubSynced: Boolean(githubResult.synced),
    githubRepo: gh.repo,
    githubBranch: gh.branch,
    githubCommitSha: githubResult.commitSha || '',
    githubCommitUrl: githubResult.commitUrl || '',
    githubError: githubResult.error || '',
    deployHookConfigured: deployHooksResult.configured,
    vercelDeployTriggered: Boolean(githubResult.synced) || deployHooksResult.triggeredCount > 0,
    savedLocalOnly: !blobToken && !githubResult.synced && !localDiskSyncFn,
  };
}

export async function syncBlogsToGitHub(normalizedPayload, options = {}) {
  const result = await commitFilesToGitHub({
    ...options,
    message: 'Update studio blogs via Admin Dashboard',
    files: [
      {
        path: 'public/blogs.json',
        contentUtf8: `${JSON.stringify(normalizedPayload, null, 2)}\n`,
      },
    ],
  });
  if (result.synced) {
    void triggerVercelDeployHooks(options);
  }
  return result;
}

export async function handleBlogsRequest({ req, res, expectedPassword }) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const isAdmin = isAdminAuthorized(req, expectedPassword);
      const includeDrafts = isTruthyQueryParam(req.url, 'includeDrafts') && isAdmin;
      const result = await readCloudBlogs(undefined, { bypassCache: includeDrafts || isAdmin });
      const cacheHeader = includeDrafts || isAdmin ? NO_STORE_CACHE_HEADER : PUBLIC_EDGE_CACHE_HEADER;
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.setHeader('Cache-Control', cacheHeader);
        res.end();
        return;
      }
      const allPosts = Array.isArray(result.posts) ? result.posts : [];
      const filteredPosts = includeDrafts
        ? allPosts
        : allPosts.filter((p) => p?.status !== 'draft');
      sendJson(res, 200, {
        ...result,
        posts: filteredPosts,
        githubConfigured: getGitHubConfig().configured,
        deployHookConfigured: getDeployHookUrls().length > 0,
      }, cacheHeader);
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      if (!isAdminAuthorized(req, expectedPassword)) {
        sendJson(res, 401, { error: 'Unauthorized admin request' });
        return;
      }
      const body = await readRequestJson(req);
      if (!body || !Array.isArray(body.posts)) {
        sendJson(res, 400, { error: 'Invalid blogs payload' });
        return;
      }
      if (!getBlobToken() && !getGitHubConfig().configured) {
        sendJson(res, 503, {
          error:
            'Persistent backend storage is not configured on this server. Add BLOB_READ_WRITE_TOKEN (and optionally GITHUB_TOKEN) in Vercel Environment Variables and redeploy.',
          code: 'PERSISTENT_STORAGE_NOT_CONFIGURED',
          cloudConfigured: false,
          githubConfigured: false,
        });
        return;
      }
      const result = await syncBlogsCollection({
        rawPayload: body,
        writeCloudFn: writeCloudBlogs,
      });
      sendJson(res, 200, result);
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Cloud storage error' });
  }
}

function extractProjectPublicPathname(urlStr = '') {
  const val = String(urlStr || '').trim();
  const match = val.match(/(?:^|\/)(projects\/[a-zA-Z0-9_.-]+)(?:\?.*)?$/);
  return match ? match[1] : null;
}

/**
 * Resolves any inline data URLs into Blob uploads (when configured) and/or atomic GitHub commits,
 * writes the updated collection manifest to Vercel Blob + GitHub + triggers Vercel Deploy Hooks.
 */
export async function syncProjectCollection({
  kind = 'showcase',
  rawProjects = [],
  writeCloudFn,
  localDiskSyncFn,
  blobTokenOverride,
  githubOptions = {},
} = {}) {
  const blobToken = getBlobToken(blobTokenOverride);
  const gh = getGitHubConfig(githubOptions);
  const manifestRelPath =
    kind === 'showcase' ? 'public/showcase-projects.json' : 'public/latest-projects.json';
  const commitMessage =
    kind === 'showcase'
      ? 'Update Our Latest Project portfolio via Admin Dashboard'
      : 'Update studio project gallery via Admin Dashboard';

  const previewMap = {};
  const stagedBinaryMap = new Map(); // repoPath -> { buffer, publicUrl }
  const remoteFetchCandidates = new Map(); // repoPath -> { fetchUrl, publicUrl }

  const resolveImageEntry = async (rawImage, entryId, fallbackLabel) => {
    const str = String(rawImage || '').trim();
    if (!str) return null;

    if (str.startsWith('data:')) {
      const parsed = parseDataUrl(str);
      const { pathname, contentType } = buildBlobPathname(entryId, parsed.contentType, fallbackLabel);
      const publicUrl = `/${pathname}`;
      const repoPath = `public/${pathname}`;
      stagedBinaryMap.set(repoPath, { buffer: parsed.buffer, publicUrl });

      if (blobToken) {
        const uploaded = await uploadImageBufferToCloud({
          id: entryId,
          buffer: parsed.buffer,
          contentType,
          fileName: fallbackLabel,
          tokenOverride: blobToken,
        });
        return { runtimeUrl: uploaded.url, diskUrl: publicUrl, repoPath };
      }

      previewMap[entryId] = str;
      return { runtimeUrl: publicUrl, diskUrl: publicUrl, repoPath };
    }

    const extractedRel = extractProjectPublicPathname(str);
    if (extractedRel && /^https?:\/\//i.test(str)) {
      const publicUrl = `/${extractedRel}`;
      const repoPath = `public/${extractedRel}`;
      remoteFetchCandidates.set(repoPath, { fetchUrl: str, publicUrl });
      return { runtimeUrl: str, diskUrl: publicUrl, repoPath };
    }

    return { runtimeUrl: str, diskUrl: str, repoPath: extractedRel ? `public/${extractedRel}` : null };
  };

  let runtimePrepared = [];
  let diskPrepared = [];

  if (kind === 'showcase') {
    for (const proj of Array.isArray(rawProjects) ? rawProjects : []) {
      if (!proj || !Array.isArray(proj.images) || proj.images.length === 0) continue;
      const runtimeImages = [];
      const diskImages = [];
      for (const imgEntry of proj.images) {
        const entryId = sanitizeId(imgEntry?.id || `sc-img-${Date.now()}`);
        const resolved = await resolveImageEntry(
          imgEntry?.image,
          entryId,
          imgEntry?.title || imgEntry?.label || proj.projectName || proj.code
        );
        if (!resolved) continue;
        const imgCommon = {
          id: entryId,
          label: String(imgEntry?.label || imgEntry?.title || '').trim(),
          title: String(imgEntry?.title || imgEntry?.label || '').trim(),
          caption: String(imgEntry?.caption || '').trim(),
          alt: String(imgEntry?.alt || '').trim(),
        };
        runtimeImages.push({ ...imgCommon, image: resolved.runtimeUrl });
        diskImages.push({ ...imgCommon, image: resolved.diskUrl });
      }
      if (runtimeImages.length === 0) continue;
      const meta = {
        id: sanitizeId(proj.id || `sc-proj-${Date.now()}`),
        code: String(proj.code || proj.projectNumber || '').trim(),
        projectNumber: String(proj.projectNumber || proj.code || '').trim(),
        projectName: String(proj.projectName || proj.projectTitle || proj.subtitle || '').trim(),
        projectTitle: String(proj.projectTitle || proj.subtitle || 'Architecture & Interior Design').trim(),
        subtitle: String(proj.subtitle || proj.projectTitle || 'Architecture & Interior Design').trim(),
        slug: String(proj.slug || '').trim(),
        description: String(proj.description || '').trim(),
        location: String(proj.location || '').trim(),
        size: String(proj.size || '').trim(),
        projectType: String(proj.projectType || '').trim(),
        category: String(proj.category || '').trim(),
        scope: String(proj.scope || '').trim(),
        coverImage: String(proj.coverImage || '').trim(),
        coverImageId: String(proj.coverImageId || '').trim(),
        seoTitle: String(proj.seoTitle || '').trim(),
        metaDescription: String(proj.metaDescription || '').trim(),
        imageAlt: String(proj.imageAlt || '').trim(),
        status: String(proj.status || '').toLowerCase() === 'draft' ? 'draft' : 'published',
        createdAt: proj.createdAt,
        updatedAt: proj.updatedAt,
        publishedAt: proj.publishedAt,
      };
      runtimePrepared.push({ ...meta, images: runtimeImages });
      diskPrepared.push({ ...meta, images: diskImages });
    }
    runtimePrepared = normalizeShowcaseList(runtimePrepared);
    diskPrepared = normalizeShowcaseList(diskPrepared);
  } else {
    for (const item of Array.isArray(rawProjects) ? rawProjects : []) {
      if (!item || !item.image || item.isSample) continue;
      const entryId = sanitizeId(item.id || `proj-${Date.now()}`);
      const resolved = await resolveImageEntry(item.image, entryId, item.title);
      if (!resolved) continue;
      runtimePrepared.push({
        id: entryId,
        title: String(item.title || 'Latest Project').trim(),
        image: resolved.runtimeUrl,
        isSample: false,
      });
      diskPrepared.push({
        id: entryId,
        title: String(item.title || 'Latest Project').trim(),
        image: resolved.diskUrl,
        isSample: false,
      });
    }
    runtimePrepared = normalizeProjectsList(runtimePrepared);
    diskPrepared = normalizeProjectsList(diskPrepared);
  }

  let savedCloudProjects = runtimePrepared;
  if (blobToken && typeof writeCloudFn === 'function') {
    const saved = await writeCloudFn(runtimePrepared, blobToken);
    savedCloudProjects = saved.projects;
  }

  if (typeof localDiskSyncFn === 'function') {
    await localDiskSyncFn({
      diskProjects: diskPrepared,
      stagedFiles: Array.from(stagedBinaryMap.entries()).map(([repoPath, val]) => ({
        repoPath,
        buffer: val.buffer,
      })),
    });
  }

  let githubResult = { attempted: false, synced: false, repo: gh.repo, branch: gh.branch };
  let deployHooksResult = { configured: getDeployHookUrls(githubOptions).length > 0, triggeredCount: 0 };

  if (gh.configured) {
    const existingTreePaths = await fetchExistingPublicProjectPaths(gh);
    const filesToCommit = [];

    for (const [repoPath, entry] of stagedBinaryMap.entries()) {
      filesToCommit.push({ path: repoPath, buffer: entry.buffer });
    }

    const missingRemoteEntries = Array.from(remoteFetchCandidates.entries()).filter(
      ([repoPath]) => !stagedBinaryMap.has(repoPath) && !existingTreePaths.has(repoPath)
    );

    if (missingRemoteEntries.length > 0) {
      await mapWithConcurrency(
        missingRemoteEntries,
        async ([repoPath, candidate]) => {
          const buf = await fetchBinaryFromUrl(candidate.fetchUrl);
          if (buf && buf.length > 0) {
            filesToCommit.push({ path: repoPath, buffer: buf });
            existingTreePaths.add(repoPath);
          }
        },
        3
      );
    }

    // Ensure any external Blob URL whose binary couldn't be staged keeps its working Blob URL in JSON
    const safeDiskProjects =
      kind === 'showcase'
        ? diskPrepared.map((proj, pIdx) => ({
            ...proj,
            images: proj.images.map((img, iIdx) => {
              const rel = extractProjectPublicPathname(img.image);
              if (rel && !stagedBinaryMap.has(`public/${rel}`) && !existingTreePaths.has(`public/${rel}`)) {
                return { ...img, image: runtimePrepared[pIdx]?.images?.[iIdx]?.image || img.image };
              }
              return img;
            }),
          }))
        : diskPrepared.map((item, idx) => {
            const rel = extractProjectPublicPathname(item.image);
            if (rel && !stagedBinaryMap.has(`public/${rel}`) && !existingTreePaths.has(`public/${rel}`)) {
              return { ...item, image: runtimePrepared[idx]?.image || item.image };
            }
            return item;
          });

    filesToCommit.push({
      path: manifestRelPath,
      contentUtf8: `${JSON.stringify(safeDiskProjects, null, 2)}\n`,
    });

    githubResult = await commitFilesToGitHub({
      ...githubOptions,
      message: commitMessage,
      files: filesToCommit,
    });

    if (githubResult.synced) {
      deployHooksResult = await triggerVercelDeployHooks(githubOptions);
      const pingUrls = [
        `${SITE_BASE_URL}/`,
        ...(kind === 'showcase'
          ? diskPrepared
              .filter((p) => p.status !== 'draft' && p.slug)
              .map((p) => `${SITE_BASE_URL}/projects/${encodeURIComponent(p.slug)}`)
          : []),
      ];
      void pingIndexNow(pingUrls);
    } else if (blobToken && kind === 'showcase') {
      const pingUrls = [
        `${SITE_BASE_URL}/`,
        ...savedCloudProjects
          .filter((p) => p.status !== 'draft' && p.slug)
          .map((p) => `${SITE_BASE_URL}/projects/${encodeURIComponent(p.slug)}`),
      ];
      void pingIndexNow(pingUrls);
    }
  }

  return {
    projects: blobToken ? savedCloudProjects : diskPrepared,
    previewMap,
    initialized: true,
    cloudConfigured: Boolean(blobToken),
    githubConfigured: gh.configured,
    githubSynced: Boolean(githubResult.synced),
    githubRepo: gh.repo,
    githubBranch: gh.branch,
    githubCommitSha: githubResult.commitSha || '',
    githubCommitUrl: githubResult.commitUrl || '',
    githubError: githubResult.error || '',
    deployHookConfigured: deployHooksResult.configured,
    vercelDeployTriggered: Boolean(githubResult.synced) || deployHooksResult.triggeredCount > 0,
    savedLocalOnly: !blobToken && !githubResult.synced && !localDiskSyncFn,
  };
}

function isTruthyQueryParam(urlStr = '', key = '') {
  try {
    const u = new URL(urlStr, SITE_BASE_URL);
    return u.searchParams.get(key) === '1' || u.searchParams.get(key) === 'true';
  } catch {
    return false;
  }
}

export async function handleCollectionRequest({
  req,
  res,
  readFn,
  writeFn,
  kind = 'latest',
  expectedPassword,
}) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const isAdmin = isAdminAuthorized(req, expectedPassword);
      const includeDrafts =
        kind === 'showcase' &&
        isTruthyQueryParam(req.url, 'includeDrafts') &&
        isAdmin;
      const result = await readFn(includeDrafts || isAdmin);
      const cacheHeader = includeDrafts || isAdmin ? NO_STORE_CACHE_HEADER : PUBLIC_EDGE_CACHE_HEADER;
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.setHeader('Cache-Control', cacheHeader);
        res.end();
        return;
      }
      const rawProjects = Array.isArray(result.projects) ? result.projects : [];
      const sortedProjects = kind === 'showcase' ? applyDynamicShowcaseOrder(rawProjects) : rawProjects;
      const projectsList =
        kind === 'showcase' && !includeDrafts
          ? sortedProjects.filter((p) => p?.status !== 'draft')
          : sortedProjects;
      sendJson(res, 200, {
        ...result,
        projects: projectsList,
        githubConfigured: getGitHubConfig().configured,
        deployHookConfigured: getDeployHookUrls().length > 0,
      }, cacheHeader);
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      if (!isAdminAuthorized(req, expectedPassword)) {
        sendJson(res, 401, { error: 'Unauthorized admin request' });
        return;
      }

      const body = await readRequestJson(req);
      if (!body || !Array.isArray(body.projects)) {
        sendJson(res, 400, { error: 'Invalid projects payload' });
        return;
      }

      if (!getBlobToken() && !getGitHubConfig().configured) {
        sendJson(res, 503, {
          error:
            'Persistent backend storage is not configured on this server. Add BLOB_READ_WRITE_TOKEN (and optionally GITHUB_TOKEN) in Vercel Environment Variables and redeploy.',
          code: 'PERSISTENT_STORAGE_NOT_CONFIGURED',
          cloudConfigured: false,
          githubConfigured: false,
        });
        return;
      }

      const result = await syncProjectCollection({
        kind,
        rawProjects: body.projects,
        writeCloudFn: writeFn,
      });
      sendJson(res, 200, result);
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    const status = err?.statusCode || (err?.code === 'INVALID_IMAGE_FORMAT' ? 400 : 500);
    sendJson(res, status, {
      error: err?.message || 'Cloud storage error',
      ...(err?.code ? { code: err.code } : {}),
    });
  }
}

export async function uploadImageBufferToCloud({
  id,
  buffer,
  contentType,
  fileName,
  tokenOverride,
}) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    const err = new Error('BLOB_READ_WRITE_TOKEN is not configured');
    err.code = 'BLOB_NOT_CONFIGURED';
    throw err;
  }
  const validated = validateImageUploadInput(contentType, fileName, buffer?.length || 0);
  const { pathname, contentType: resolvedType } = buildBlobPathname(id, validated.contentType, fileName);
  const blob = await put(pathname, buffer, {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: resolvedType,
    cacheControlMaxAge: 31536000,
    token,
  });
  return { url: blob.url, pathname: blob.pathname, contentType: resolvedType };
}

export async function uploadImageBufferToCloudOrGitHub({
  id,
  buffer,
  contentType,
  fileName,
  tokenOverride,
  githubOptions = {},
}) {
  const token = getBlobToken(tokenOverride);
  if (token) {
    return uploadImageBufferToCloud({ id, buffer, contentType, fileName, tokenOverride: token });
  }

  const validated = validateImageUploadInput(contentType, fileName, buffer?.length || 0);
  const gh = getGitHubConfig(githubOptions);
  if (!gh.configured) {
    const err = new Error('BLOB_READ_WRITE_TOKEN is not configured');
    err.code = 'BLOB_NOT_CONFIGURED';
    throw err;
  }

  const { pathname, contentType: resolvedType } = buildBlobPathname(id, validated.contentType, fileName);
  const commitRes = await commitFilesToGitHub({
    ...githubOptions,
    message: `Upload project image ${pathname} via Admin Dashboard`,
    files: [{ path: `public/${pathname}`, buffer }],
  });

  if (!commitRes.synced) {
    throw new Error(commitRes.error || 'Failed to upload image to GitHub');
  }

  void triggerVercelDeployHooks(githubOptions);
  return {
    url: `/${pathname}`,
    pathname,
    contentType: resolvedType,
    storage: 'github',
    githubSynced: true,
    githubCommitSha: commitRes.commitSha || '',
    githubCommitUrl: commitRes.commitUrl || '',
  };
}

export async function createClientImageUploadToken({
  id,
  contentType,
  fileName,
  tokenOverride,
}) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    const err = new Error('BLOB_READ_WRITE_TOKEN is not configured');
    err.code = 'BLOB_NOT_CONFIGURED';
    throw err;
  }
  const validated = validateImageUploadInput(contentType, fileName, 0);
  const { pathname, filename, contentType: resolvedType } = buildBlobPathname(id, validated.contentType, fileName);
  const clientToken = await generateClientTokenFromReadWriteToken({
    pathname,
    token,
    allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maximumSizeInBytes: MAX_UPLOAD_BYTES,
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 31536000,
  });
  return { clientToken, pathname, filename, contentType: resolvedType };
}

export async function readRequestBuffer(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  if (req.body && typeof req.body === 'object') {
    return Buffer.from(JSON.stringify(req.body), 'utf8');
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export async function readRequestJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const buf = await readRequestBuffer(req);
  if (!buf.length) return {};
  return JSON.parse(buf.toString('utf8'));
}

export function sendJson(res, statusCode, payload, cacheControl = NO_STORE_CACHE_HEADER) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  if (cacheControl !== NO_STORE_CACHE_HEADER) {
    res.setHeader('CDN-Cache-Control', PUBLIC_EDGE_CACHE_HEADER);
  }
  res.end(JSON.stringify(payload));
}

function escapeXml(value = '') {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(urlOrPath = '') {
  const val = String(urlOrPath || '').trim();
  if (!val) return `${SITE_BASE_URL}/hero/hero-1.jpg`;
  if (/^https?:\/\//i.test(val)) return val;
  return `${SITE_BASE_URL}${val.startsWith('/') ? val : `/${val}`}`;
}

export async function resolveBlogPostsForFeed(tokenOverride) {
  try {
    const cloud = await readCloudBlogs(tokenOverride);
    if (cloud.initialized && Array.isArray(cloud.posts) && cloud.posts.length > 0) {
      return cloud.posts.filter((p) => p?.status !== 'draft');
    }
  } catch {
    // Fall back to bundled public/blogs.json
  }

  try {
    const diskPath = path.resolve(process.cwd(), 'public', 'blogs.json');
    const raw = await fs.readFile(diskPath, 'utf8');
    const parsed = normalizeBlogsPayload(JSON.parse(raw));
    if (Array.isArray(parsed.posts) && parsed.posts.length > 0) {
      return parsed.posts.filter((p) => p?.status !== 'draft');
    }
  } catch {
    // Ignore disk read error
  }
  return [];
}

export async function resolveShowcaseProjectsForFeed(tokenOverride) {
  try {
    const cloud = await readCloudShowcaseProjects(tokenOverride);
    if (cloud.initialized && Array.isArray(cloud.projects) && cloud.projects.length > 0) {
      return cloud.projects.filter((p) => p?.status !== 'draft');
    }
  } catch {
    // Fall back to bundled public/showcase-projects.json
  }

  try {
    const diskPath = path.resolve(process.cwd(), 'public', 'showcase-projects.json');
    const raw = await fs.readFile(diskPath, 'utf8');
    const parsed = normalizeShowcaseList(JSON.parse(raw));
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((p) => p?.status !== 'draft');
    }
  } catch {
    // Ignore disk read error
  }
  return [];
}

export function buildSitemapXml(posts = [], showcaseProjects = []) {
  const today = new Date().toISOString().slice(0, 10);
  const coreUrls = [
    { loc: `${SITE_BASE_URL}/`, changefreq: 'weekly', priority: '1.0', image: `${SITE_BASE_URL}/hero/hero-1.jpg`, title: 'Efive Studio — Architecture, Interiors & Vastu' },
    { loc: `${SITE_BASE_URL}/about-us`, changefreq: 'monthly', priority: '0.85', image: `${SITE_BASE_URL}/hero/hero-2-wide.webp`, title: 'About Us & Architects Team — Efive Studio' },
    { loc: `${SITE_BASE_URL}/blogs`, changefreq: 'weekly', priority: '0.90', image: `${SITE_BASE_URL}/hero/hero-3-wide.webp`, title: 'Architecture, Interiors & Vastu Blogs — Efive Studio' },
    { loc: `${SITE_BASE_URL}/construction-calculator`, changefreq: 'monthly', priority: '0.90', image: `${SITE_BASE_URL}/hero/hero-4-wide.webp`, title: 'Construction Cost Calculator — Efive Studio' },
    { loc: `${SITE_BASE_URL}/vastu-calculator`, changefreq: 'monthly', priority: '0.90', image: `${SITE_BASE_URL}/services/vastu-design.webp`, title: 'Vastu Cost Calculator — Efive Studio' },
  ];

  const projectUrls = (Array.isArray(showcaseProjects) ? showcaseProjects : [])
    .filter((p) => p?.status !== 'draft' && p?.slug)
    .map((proj) => ({
      loc: `${SITE_BASE_URL}/projects/${encodeURIComponent(proj.slug)}`,
      changefreq: 'weekly',
      priority: '0.85',
      image: toAbsoluteUrl(proj.coverImage || proj.images?.[0]?.image),
      title: proj.seoTitle || `${proj.code}${proj.projectName && proj.projectName !== proj.code ? ` — ${proj.projectName}` : ''} | Efive Studio`,
    }));

  const blogUrls = (Array.isArray(posts) ? posts : [])
    .filter((p) => p?.status !== 'draft' && (p?.slug || p?.id))
    .map((post) => ({
      loc: `${SITE_BASE_URL}/blogs/${encodeURIComponent(post.slug || post.id)}`,
      changefreq: 'monthly',
      priority: '0.80',
      image: toAbsoluteUrl(post.coverImage),
      title: post.seoTitle || post.title || 'Efive Studio Journal',
    }));

  const entries = [...coreUrls, ...projectUrls, ...blogUrls]
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
    <image:image>
      <image:loc>${escapeXml(entry.image)}</image:loc>
      <image:title>${escapeXml(entry.title)}</image:title>
    </image:image>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;
}

export function buildRssXml(posts = []) {
  const buildDate = new Date().toUTCString();
  const items = (Array.isArray(posts) ? posts : [])
    .filter((p) => p?.status !== 'draft' && (p?.slug || p?.id) && p?.title)
    .map((post) => {
      const link = `${SITE_BASE_URL}/blogs/${encodeURIComponent(post.slug || post.id)}`;
      const cover = toAbsoluteUrl(post.coverImage);
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <category>${escapeXml(post.category || 'Architecture')}</category>
      <description>${escapeXml(post.excerpt || post.title)}</description>
      <author>abhimanyu@efivestudio.in (${escapeXml(post.author || 'efivestudio')})</author>
      <enclosure url="${escapeXml(cover)}" type="image/webp" length="0" />
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Efive Studio — Architecture, Interior Design &amp; Vastu Journal</title>
    <link>${SITE_BASE_URL}/blogs</link>
    <description>Practical guides on villa architecture, interior joinery, 81-Pada Vastu alignment, and construction cost control by Efive Studio.</description>
    <language>en-in</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${SITE_BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export async function pingIndexNow(urls = [], options = {}) {
  const key = options.key || process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY;
  const cleanUrls = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [])
        .map((u) => String(u || '').trim())
        .filter((u) => u.startsWith(SITE_BASE_URL))
    )
  ).slice(0, 100);

  if (cleanUrls.length === 0) {
    return { ok: false, skipped: true, reason: 'No valid site URLs provided' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'www.efivestudio.in',
        key,
        keyLocation: `${SITE_BASE_URL}/efivestudio-indexnow.txt`,
        urlList: cleanUrls,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    return {
      ok: res.ok,
      status: res.status,
      submittedCount: cleanUrls.length,
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'IndexNow request failed',
    };
  }
}

export async function handleSitemapRequest({ req, res, tokenOverride }) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.end('Method not allowed');
      return;
    }
    const [posts, showcaseProjects] = await Promise.all([
      resolveBlogPostsForFeed(tokenOverride),
      resolveShowcaseProjectsForFeed(tokenOverride),
    ]);
    const xml = buildSitemapXml(posts, showcaseProjects);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    res.end(req.method === 'HEAD' ? '' : xml);
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Unable to generate sitemap' });
  }
}

export async function handleRssRequest({ req, res, tokenOverride }) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.end('Method not allowed');
      return;
    }
    const posts = await resolveBlogPostsForFeed(tokenOverride);
    const xml = buildRssXml(posts);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    res.end(req.method === 'HEAD' ? '' : xml);
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Unable to generate RSS feed' });
  }
}

export async function handleIndexNowRequest({ req, res, expectedPassword, tokenOverride }) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }
    if (!isAdminAuthorized(req, expectedPassword)) {
      sendJson(res, 401, { error: 'Unauthorized admin request' });
      return;
    }
    const body = await readRequestJson(req);
    const [posts, showcaseProjects] = await Promise.all([
      resolveBlogPostsForFeed(tokenOverride),
      resolveShowcaseProjectsForFeed(tokenOverride),
    ]);
    const defaultUrls = [
      `${SITE_BASE_URL}/`,
      `${SITE_BASE_URL}/about-us`,
      `${SITE_BASE_URL}/blogs`,
      `${SITE_BASE_URL}/construction-calculator`,
      `${SITE_BASE_URL}/vastu-calculator`,
      ...showcaseProjects.filter((p) => p?.slug).map((p) => `${SITE_BASE_URL}/projects/${encodeURIComponent(p.slug)}`),
      ...posts.filter((p) => p?.status !== 'draft').map((p) => `${SITE_BASE_URL}/blogs/${encodeURIComponent(p.slug || p.id)}`),
    ];
    const requestedUrls = Array.isArray(body?.urls) && body.urls.length > 0 ? body.urls : defaultUrls;
    const result = await pingIndexNow(requestedUrls);
    sendJson(res, 200, {
      ...result,
      sitemapUrl: `${SITE_BASE_URL}/sitemap.xml`,
      rssUrl: `${SITE_BASE_URL}/rss.xml`,
      urls: requestedUrls,
    });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'IndexNow submission error' });
  }
}
