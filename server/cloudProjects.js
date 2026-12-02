import { timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';

export const INDEX_BLOB_PATH = 'latest-projects.json';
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

export async function readCloudProjects(tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    return { projects: [], initialized: false, cloudConfigured: false };
  }

  try {
    const result = await get(INDEX_BLOB_PATH, {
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
      projects: normalizeProjectsList(parsed),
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

export async function writeCloudProjects(projects, tokenOverride) {
  const token = getBlobToken(tokenOverride);
  if (!token) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured');
  }
  const normalized = normalizeProjectsList(projects);
  const blob = await put(INDEX_BLOB_PATH, JSON.stringify(normalized, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    token,
  });
  return { projects: normalized, blob };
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
