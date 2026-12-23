import {
  createClientImageUploadToken,
  isAdminAuthorized,
  readRequestJson,
  sendJson,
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

    const body = await readRequestJson(req);
    const tokenResult = await createClientImageUploadToken({
      id: body?.id,
      contentType: body?.contentType,
      fileName: body?.fileName,
    });

    sendJson(res, 200, tokenResult);
  } catch (err) {
    const status = err?.statusCode || (err?.code === 'BLOB_NOT_CONFIGURED' ? 503 : 500);
    sendJson(res, status, {
      error: err?.message || 'Unable to create upload token',
      ...(err?.code ? { code: err.code } : {}),
    });
  }
}
