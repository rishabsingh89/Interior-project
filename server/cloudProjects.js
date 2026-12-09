import { timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';

export const INDEX_BLOB_PATH = 'latest-projects.json';
export const SHOWCASE_BLOB_PATH = 'showcase-projects.json';
export const SERVICE_IMAGES_BLOB_PATH = 'service-images.json';
export const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AbhimanyuE5';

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
