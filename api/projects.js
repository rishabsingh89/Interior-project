import {
  handleCollectionRequest,
  readCloudProjects,
  writeCloudProjects,
} from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleCollectionRequest({
    req,
    res,
    readFn: () => readCloudProjects(),
    writeFn: (projects) => writeCloudProjects(projects),
  });
}
