import {
  handleCollectionRequest,
  readCloudShowcaseProjects,
  writeCloudShowcaseProjects,
} from '../server/cloudProjects.js';

export default async function handler(req, res) {
  return handleCollectionRequest({
    req,
    res,
    kind: 'showcase',
    readFn: (bypassCache) => readCloudShowcaseProjects(undefined, { bypassCache }),
    writeFn: (projects, tokenOverride) => writeCloudShowcaseProjects(projects, tokenOverride),
  });
}
