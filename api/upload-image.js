import {
  isAdminAuthorized,
  parseDataUrl,
  readRequestBuffer,
  readRequestJson,
  sendJson,
  uploadImageBufferToCloudOrGitHub,
} from '../server/cloudProjects.js';

export default async function handler(req, res) {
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

    if (!isAdminAuthorized(req)) {
      sendJson(res, 401, { error: 'Unauthorized admin request' });
      return;
    }

    const rawContentType = String(req.headers['content-type'] || '').toLowerCase();

    if (rawContentType.startsWith('image/') || rawContentType === 'application/octet-stream') {
      const buffer = await readRequestBuffer(req);
      if (!buffer.length) {
        sendJson(res, 400, { error: 'Empty image upload' });
        return;
      }
      const headerId = req.headers['x-project-id'];
      const headerName = req.headers['x-file-name'];
      const uploaded = await uploadImageBufferToCloudOrGitHub({
        id: Array.isArray(headerId) ? headerId[0] : headerId,
        buffer,
        contentType: rawContentType.startsWith('image/') ? rawContentType : 'image/jpeg',
        fileName: Array.isArray(headerName) ? headerName[0] : headerName,
      });
      sendJson(res, 200, uploaded);
      return;
    }

    const body = await readRequestJson(req);
    const { buffer, contentType } = parseDataUrl(body?.dataUrl);
    const uploaded = await uploadImageBufferToCloudOrGitHub({
      id: body?.id,
      buffer,
      contentType,
      fileName: body?.fileName,
    });
    sendJson(res, 200, uploaded);
  } catch (err) {
    const status = err?.statusCode || (err?.code === 'BLOB_NOT_CONFIGURED' ? 503 : 500);
    sendJson(res, status, {
      error: err?.message || 'Unable to upload image',
      ...(err?.code ? { code: err.code } : {}),
    });
  }
}
