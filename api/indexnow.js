import { handleIndexNowRequest } from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleIndexNowRequest({ req, res });
}
