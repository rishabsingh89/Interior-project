import { handleSitemapRequest } from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleSitemapRequest({ req, res });
}
