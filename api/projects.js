import {
  handleCollectionRequest,
  readCloudProjects,
  writeCloudProjects,
} from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleCollectionRequest({
    req,
    res,
    kind: 'latest',
    readFn: () => readCloudProjects(),
    writeFn: (projects, tokenOverride) => writeCloudProjects(projects, tokenOverride),
  });
}
