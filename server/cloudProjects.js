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
  'image/avif': 'avif',
  'image/gif': 'gif',
};

const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
};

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
    return { ext: MIME_TO_EXT[normalizedType], contentType: normalizedType };
  }
  const match = String(fallbackName || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  if (match && EXT_TO_MIME[match[1]]) {
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    return { ext, contentType: EXT_TO_MIME[match[1]] };
  }
  return { ext: 'jpg', contentType: 'image/jpeg' };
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
    throw new Error('Invalid image data URL');
  }
  const rawType = match[1].toLowerCase();
  if (!rawType.startsWith('image/')) {
    throw new Error('Only image uploads are allowed');
  }
  const buffer = Buffer.from(match[2], 'base64');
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

export function normalizeShowcaseList(items) {
  if (!Array.isArray(items)) return [];
  const normalized = [];

  for (let i = 0; i < items.length; i += 1) {
    const project = items[i];
    if (!project || typeof project !== 'object') continue;
    const rawImages = Array.isArray(project.images) ? project.images : [];
    const seen = new Set();
    const images = [];

    for (let j = 0; j < rawImages.length; j += 1) {
      const entry = rawImages[j];
      const imageUrl = typeof entry === 'string' ? entry.trim() : String(entry?.image || '').trim();
      if (!imageUrl || seen.has(imageUrl)) continue;
      seen.add(imageUrl);
      images.push({
        id: sanitizeId(entry?.id || `sc-img-${i + 1}-${j + 1}`),
        image: imageUrl,
        label: String(entry?.label || '').trim(),
      });
    }

    if (images.length === 0) continue;
    normalized.push({
      id: sanitizeId(project.id || `sc-proj-${i + 1}`),
      code: String(project.code || `Project ${String(normalized.length + 1).padStart(2, '0')}`).trim(),
      subtitle: String(project.subtitle || 'Interior Design').trim(),
      location: String(project.location || '').trim(),
      size: String(project.size || '').trim(),
      projectType: String(project.projectType || '').trim(),
      category: String(project.category || '').trim(),
      scope: String(project.scope || '').trim(),
      images,
    });
  }

  return normalized;
}

export function normalizeServiceImagesMap(input) {
  const obj = input && typeof input === 'object' ? input : {};
  return {
    architecture: String(obj.architecture || '').trim(),
    interiors: String(obj.interiors || '').trim(),
    vastu: String(obj.vastu || '').trim(),
  };
}

export async function readCloudJson(blobPath, normalizer, tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { projects: [], initialized: false, cloudConfigured: false };
  }

  try {
    const result = await get(blobPath, {
      access: 'public',
      useCache: false,
      token,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return { projects: [], initialized: false, cloudConfigured: true };
    }

    const rawText = await new Response(result.stream).text();
    const parsed = JSON.parse(rawText);
    return {
      projects: normalizer(parsed),
      initialized: true,
      cloudConfigured: true,
    };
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
    cacheControlMaxAge: 60,
    token,
  });
  return { projects: normalized, blob };
}

export function readCloudProjects(tokenOverride) {
  return readCloudJson(INDEX_BLOB_PATH, normalizeProjectsList, tokenOverride);
}

export function writeCloudProjects(projects, tokenOverride) {
  return writeCloudJson(INDEX_BLOB_PATH, projects, normalizeProjectsList, tokenOverride);
}

export function readCloudShowcaseProjects(tokenOverride) {
  return readCloudJson(SHOWCASE_BLOB_PATH, normalizeShowcaseList, tokenOverride);
}

export function writeCloudShowcaseProjects(projects, tokenOverride) {
  return writeCloudJson(SHOWCASE_BLOB_PATH, projects, normalizeShowcaseList, tokenOverride);
}

export async function readCloudServiceImages(tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { images: null, initialized: false, cloudConfigured: false };
  }

  try {
    const result = await get(SERVICE_IMAGES_BLOB_PATH, {
      access: 'public',
      useCache: false,
      token,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return { images: null, initialized: false, cloudConfigured: true };
    }

    const rawText = await new Response(result.stream).text();
    const parsed = normalizeServiceImagesMap(JSON.parse(rawText));
    const hasAny = Boolean(parsed.architecture || parsed.interiors || parsed.vastu);
    return {
      images: parsed,
      initialized: hasAny,
      cloudConfigured: true,
    };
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
      const result = await readCloudServiceImages();
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.end();
        return;
      }
      sendJson(res, 200, result);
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

    posts.push({
      id,
      category,
      title,
      excerpt: String(raw.excerpt || '').trim(),
      description: String(raw.description || '').trim(),
      tip: String(raw.tip || '').trim(),
      coverImage: String(raw.coverImage || '/hero/hero-1-wide.webp').trim(),
      author: String(raw.author || 'EFive Studio Desk').trim(),
      authorRole: String(raw.authorRole || 'Architecture & Interiors').trim(),
      date: String(raw.date || '').trim(),
      readTime: String(raw.readTime || '3 min read').trim(),
      highlights,
      sections,
    });
  }

  return {
    categories: categories.length > 0 ? categories : [...DEFAULT_BLOG_CATEGORIES_SERVER],
    posts,
  };
}

export async function readCloudBlogs(tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { categories: DEFAULT_BLOG_CATEGORIES_SERVER, posts: [], initialized: false, cloudConfigured: false };
  }

  try {
    const result = await get(BLOGS_BLOB_PATH, {
      access: 'public',
      useCache: false,
      token,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return { categories: DEFAULT_BLOG_CATEGORIES_SERVER, posts: [], initialized: false, cloudConfigured: true };
    }

    const rawText = await new Response(result.stream).text();
    const parsed = normalizeBlogsPayload(JSON.parse(rawText));
    return {
      ...parsed,
      initialized: true,
      cloudConfigured: true,
    };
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
  return { ...normalized, blob };
}

const DEFAULT_GITHUB_REPO = 'rishabsingh89/Interior-project';
const DEFAULT_GITHUB_BRANCH = 'main';

export async function syncBlogsToGitHub(normalizedPayload, options = {}) {
  const token = options.githubToken || process.env.GITHUB_TOKEN || '';
  if (!token) {
    return { attempted: false, synced: false };
  }

  const repo = options.githubRepo || process.env.GITHUB_REPO || DEFAULT_GITHUB_REPO;
  const branch = options.githubBranch || process.env.GITHUB_BRANCH || DEFAULT_GITHUB_BRANCH;
  const filePath = 'public/blogs.json';
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'efive-studio-admin',
  };

  try {
    let sha;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing?.sha;
    }

    const content = Buffer.from(`${JSON.stringify(normalizedPayload, null, 2)}\n`, 'utf8').toString('base64');
    const putBody = {
      message: 'Update studio blogs via Admin Dashboard',
      content,
      branch,
      ...(sha ? { sha } : {}),
    };

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putBody),
    });

    if (!putRes.ok) {
      const errText = await putRes.text().catch(() => '');
      return {
        attempted: true,
        synced: false,
        error: errText || `GitHub API returned ${putRes.status}`,
      };
    }

    return { attempted: true, synced: true };
  } catch (err) {
    return {
      attempted: true,
      synced: false,
      error: err?.message || 'GitHub sync failed',
    };
  }
}

export async function handleBlogsRequest({ req, res, expectedPassword }) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const result = await readCloudBlogs();
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.end();
        return;
      }
      sendJson(res, 200, result);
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
      const saved = await writeCloudBlogs(body);
      const githubResult = await syncBlogsToGitHub({
        categories: saved.categories,
        posts: saved.posts,
      });
      const blogUrls = [
        `${SITE_BASE_URL}/`,
        `${SITE_BASE_URL}/blogs`,
        ...saved.posts.map((p) => `${SITE_BASE_URL}/blogs/${encodeURIComponent(p.id)}`),
      ];
      void pingIndexNow(blogUrls);
      sendJson(res, 200, {
        categories: saved.categories,
        posts: saved.posts,
        initialized: true,
        cloudConfigured: true,
        githubSynced: Boolean(githubResult?.synced),
      });
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    sendJson(res, 500, { error: err?.message || 'Cloud storage error' });
  }
}

export async function handleCollectionRequest({ req, res, readFn, writeFn, expectedPassword }) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const result = await readFn();
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.end();
        return;
      }
      sendJson(res, 200, result);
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

      const saved = await writeFn(body.projects);
      sendJson(res, 200, {
        projects: saved.projects,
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

export async function uploadImageBufferToCloud({
  id,
  buffer,
  contentType,
  fileName,
  tokenOverride,
}) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  const { pathname, contentType: resolvedType } = buildBlobPathname(id, contentType, fileName);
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

export async function createClientImageUploadToken({
  id,
  contentType,
  fileName,
  tokenOverride,
}) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  const { pathname, filename, contentType: resolvedType } = buildBlobPathname(id, contentType, fileName);
  const clientToken = await generateClientTokenFromReadWriteToken({
    pathname,
    token,
    allowedContentTypes: ['image/*'],
    maximumSizeInBytes: 25 * 1024 * 1024,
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

export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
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
      return cloud.posts;
    }
  } catch {
    // Fall back to bundled public/blogs.json
  }

  try {
    const diskPath = path.resolve(process.cwd(), 'public', 'blogs.json');
    const raw = await fs.readFile(diskPath, 'utf8');
    const parsed = normalizeBlogsPayload(JSON.parse(raw));
    if (Array.isArray(parsed.posts) && parsed.posts.length > 0) {
      return parsed.posts;
    }
  } catch {
    // Ignore disk read error
  }
  return [];
}

export function buildSitemapXml(posts = []) {
  const today = new Date().toISOString().slice(0, 10);
  const coreUrls = [
    { loc: `${SITE_BASE_URL}/`, changefreq: 'weekly', priority: '1.0', image: `${SITE_BASE_URL}/hero/hero-1.jpg`, title: 'Efive Studio — Architecture, Interiors & Vastu' },
    { loc: `${SITE_BASE_URL}/about-us`, changefreq: 'monthly', priority: '0.85', image: `${SITE_BASE_URL}/hero/hero-2-wide.webp`, title: 'About Us & Architects Team — Efive Studio' },
    { loc: `${SITE_BASE_URL}/blogs`, changefreq: 'weekly', priority: '0.90', image: `${SITE_BASE_URL}/hero/hero-3-wide.webp`, title: 'Architecture, Interiors & Vastu Blogs — Efive Studio' },
    { loc: `${SITE_BASE_URL}/construction-calculator`, changefreq: 'monthly', priority: '0.90', image: `${SITE_BASE_URL}/hero/hero-4-wide.webp`, title: 'Construction Cost Calculator — Efive Studio' },
    { loc: `${SITE_BASE_URL}/vastu-calculator`, changefreq: 'monthly', priority: '0.90', image: `${SITE_BASE_URL}/services/vastu-design.webp`, title: 'Vastu Cost Calculator — Efive Studio' },
  ];

  const blogUrls = (Array.isArray(posts) ? posts : [])
    .filter((p) => p?.id)
    .map((post) => ({
      loc: `${SITE_BASE_URL}/blogs/${encodeURIComponent(post.id)}`,
      changefreq: 'monthly',
      priority: '0.80',
      image: toAbsoluteUrl(post.coverImage),
      title: post.title || 'Efive Studio Journal',
    }));

  const entries = [...coreUrls, ...blogUrls]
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
    .filter((p) => p?.id && p?.title)
    .map((post) => {
      const link = `${SITE_BASE_URL}/blogs/${encodeURIComponent(post.id)}`;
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
    const posts = await resolveBlogPostsForFeed(tokenOverride);
    const xml = buildSitemapXml(posts);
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
    const posts = await resolveBlogPostsForFeed(tokenOverride);
    const defaultUrls = [
      `${SITE_BASE_URL}/`,
      `${SITE_BASE_URL}/about-us`,
      `${SITE_BASE_URL}/blogs`,
      `${SITE_BASE_URL}/construction-calculator`,
      `${SITE_BASE_URL}/vastu-calculator`,
      ...posts.map((p) => `${SITE_BASE_URL}/blogs/${encodeURIComponent(p.id)}`),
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
