import { handleServiceImagesRequest } from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleServiceImagesRequest({ req, res });
}
