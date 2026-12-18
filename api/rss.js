import { handleRssRequest } from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleRssRequest({ req, res });
}
