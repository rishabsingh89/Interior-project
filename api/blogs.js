import { handleBlogsRequest } from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleBlogsRequest({ req, res });
}
