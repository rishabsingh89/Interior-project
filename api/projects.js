import {
  isAdminAuthorized,
  readCloudProjects,
  readRequestJson,
  sendJson,
  writeCloudProjects,
} from '../server/cloudProjects.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      const result = await readCloudProjects();
      if (req.method === 'HEAD') {
        res.statusCode = 200;
        res.end();
        return;
      }
      sendJson(res, 200, result);
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      if (!isAdminAuthorized(req)) {
        sendJson(res, 401, { error: 'Unauthorized admin request' });
        return;
      }

      const body = await readRequestJson(req);
      if (!body || !Array.isArray(body.projects)) {
        sendJson(res, 400, { error: 'Invalid projects payload' });
        return;
      }

      const saved = await writeCloudProjects(body.projects);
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
