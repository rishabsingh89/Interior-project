import {
  handleCollectionRequest,
  readCloudShowcaseProjects,
  writeCloudShowcaseProjects,
} from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleCollectionRequest({
    req,
    res,
    readFn: () => readCloudShowcaseProjects(),
    writeFn: (projects) => writeCloudShowcaseProjects(projects),
  });
}
