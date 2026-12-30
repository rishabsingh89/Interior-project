import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {
  buildBlobPathname,
  createClientImageUploadToken,
  getDeployHookUrls,
  getGitHubConfig,
  handleIndexNowRequest,
  handleRssRequest,
  handleSitemapRequest,
  isAdminAuthorized,
  applyDynamicShowcaseOrder,
  normalizeBlogsPayload,
  normalizeProjectsList,
  normalizeServiceImagesMap,
  normalizeShowcaseList,
  parseDataUrl,
  readCloudBlogs,
  readCloudProjects,
  readCloudServiceImages,
  readCloudShowcaseProjects,
  readRequestBuffer,
  readRequestJson,
  sendJson,
  syncBlogsCollection,
  syncBlogsToGitHub,
  syncProjectCollection,
  uploadImageBufferToCloud,
  validateImageUploadInput,
  writeCloudBlogs,
  writeCloudProjects,
  writeCloudServiceImages,
  writeCloudShowcaseProjects,
} from './server/cloudProjects.js';

function createLocalProjectSyncPlugin(env) {
  const disableCloudInDev = process.env.EFIVE_DISABLE_CLOUD_IN_DEV === '1';
  const blobToken = disableCloudInDev
    ? ''
    : env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN || '';
  const adminPassword = env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'AbhimanyuE5';
  const publicDir = path.resolve(process.cwd(), 'public');
  const projectsDir = path.join(publicDir, 'projects');
  const manifestPath = path.join(publicDir, 'latest-projects.json');
  const showcaseManifestPath = path.join(publicDir, 'showcase-projects.json');
  const serviceImagesPath = path.join(publicDir, 'service-images.json');
  const blogsPath = path.join(publicDir, 'blogs.json');
  const githubToken = disableCloudInDev
    ? ''
    : env.GITHUB_TOKEN || process.env.GITHUB_TOKEN || '';

  async function readDiskFile(filePath, normalizer) {
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      return normalizer(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  async function writeDiskFile(filePath, items, normalizer) {
    await fs.mkdir(publicDir, { recursive: true });
    const normalized = normalizer(items);
    await fs.writeFile(filePath, JSON.stringify(normalized, null, 2), 'utf8');
    return normalized;
  }

  function readDiskManifest() {
    return readDiskFile(manifestPath, normalizeProjectsList);
  }

  function writeDiskManifest(projects) {
    return writeDiskFile(manifestPath, projects, normalizeProjectsList);
  }

  async function handleLocalCollection(req, res, { kind, filePath, normalizer, readCloud, writeCloud }) {
    const githubOptions = {
      githubToken,
      githubRepo: env.GITHUB_REPO || process.env.GITHUB_REPO,
      githubBranch: env.GITHUB_BRANCH || process.env.GITHUB_BRANCH,
      deployHooks: env.VERCEL_DEPLOY_HOOK_URL || process.env.VERCEL_DEPLOY_HOOK_URL,
    };
    const gh = getGitHubConfig(githubOptions);
    const deployHookConfigured = getDeployHookUrls(githubOptions).length > 0;

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (blobToken) {
        try {
          const cloud = await readCloud(blobToken);
          if (cloud.initialized || cloud.projects.length > 0) {
            const includeDrafts =
              kind === 'showcase' &&
              req.url.includes('includeDrafts=1') &&
              isAdminAuthorized(req, adminPassword);
            const ordered =
              kind === 'showcase' ? applyDynamicShowcaseOrder(cloud.projects) : cloud.projects;
            const filtered =
              kind === 'showcase' && !includeDrafts
                ? ordered.filter((p) => p?.status !== 'draft')
                : ordered;
            sendJson(res, 200, {
              ...cloud,
              projects: filtered,
              githubConfigured: gh.configured,
              deployHookConfigured: deployHookConfigured,
            });
            return;
          }
        } catch {
          // Offline or transient cloud read failure — fall back to disk manifest
        }
      }
      const diskProjects = await readDiskFile(filePath, normalizer);
      const includeDrafts =
        kind === 'showcase' &&
        req.url.includes('includeDrafts=1') &&
        isAdminAuthorized(req, adminPassword);
      const orderedDisk =
        kind === 'showcase' ? applyDynamicShowcaseOrder(diskProjects) : diskProjects;
      const filteredDisk =
        kind === 'showcase' && !includeDrafts
          ? orderedDisk.filter((p) => p?.status !== 'draft')
          : orderedDisk;
      sendJson(res, 200, {
        projects: filteredDisk,
        initialized: diskProjects.length > 0,
        cloudConfigured: Boolean(blobToken),
        githubConfigured: gh.configured,
        deployHookConfigured,
      });
      return;
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      if (!isAdminAuthorized(req, adminPassword)) {
        sendJson(res, 401, { error: 'Unauthorized admin request' });
        return;
      }
      const body = await readRequestJson(req);
      if (!body || !Array.isArray(body.projects)) {
        sendJson(res, 400, { error: 'Invalid projects payload' });
        return;
      }

      const result = await syncProjectCollection({
        kind,
        rawProjects: body.projects,
        writeCloudFn: blobToken ? writeCloud : undefined,
        blobTokenOverride: blobToken,
        githubOptions,
        localDiskSyncFn: async ({ diskProjects, stagedFiles }) => {
          if (Array.isArray(stagedFiles) && stagedFiles.length > 0) {
            await fs.mkdir(projectsDir, { recursive: true });
            await Promise.all(
              stagedFiles.map(async (f) => {
                const targetPath = path.resolve(process.cwd(), f.repoPath);
                await fs.mkdir(path.dirname(targetPath), { recursive: true });
                await fs.writeFile(targetPath, f.buffer);
              })
            );
          }
          const sourceForDisk = Array.isArray(body.localProjects) ? body.localProjects : diskProjects;
          await writeDiskFile(filePath, sourceForDisk, normalizer);
        },
      });
      sendJson(res, 200, result);
    }
  }

  async function saveImageToDiskAndCloud({ id, buffer, contentType, fileName }) {
    const validated = validateImageUploadInput(contentType, fileName, buffer?.length || 0);
    const { filename, contentType: resolvedType } = buildBlobPathname(id, validated.contentType, fileName);
    await fs.mkdir(projectsDir, { recursive: true });
    await fs.writeFile(path.join(projectsDir, filename), buffer);
    const localPath = `/projects/${filename}`;

    if (blobToken) {
      const cloudRes = await uploadImageBufferToCloud({
        id,
        buffer,
        contentType: resolvedType,
        fileName: filename,
        tokenOverride: blobToken,
      });
      return { url: cloudRes.url, localPath, pathname: cloudRes.pathname, contentType: resolvedType };
    }

    return { url: localPath, localPath, pathname: `projects/${filename}`, contentType: resolvedType };
  }

  async function extractImagePayload(req) {
    const rawContentType = String(req.headers['content-type'] || '').toLowerCase();
    if (rawContentType.startsWith('image/') || rawContentType === 'application/octet-stream') {
      const buffer = await readRequestBuffer(req);
      const headerId = req.headers['x-project-id'];
      const headerName = req.headers['x-file-name'];
      return {
        id: Array.isArray(headerId) ? headerId[0] : headerId,
        fileName: Array.isArray(headerName) ? headerName[0] : headerName,
        contentType: rawContentType.startsWith('image/') ? rawContentType : 'image/jpeg',
        buffer,
      };
    }

    const body = await readRequestJson(req);
    const parsed = parseDataUrl(body?.dataUrl);
    return {
      id: body?.id,
      fileName: body?.fileName,
      contentType: parsed.contentType,
      buffer: parsed.buffer,
    };
  }

  return {
    name: 'efive-local-project-sync',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = String(req.url || '').split('?')[0];
        if (pathname === '/sitemap.xml' || pathname === '/api/sitemap') {
          await handleSitemapRequest({ req, res, tokenOverride: blobToken });
          return;
        }
        if (pathname === '/rss.xml' || pathname === '/api/rss') {
          await handleRssRequest({ req, res, tokenOverride: blobToken });
          return;
        }
        if (!pathname.startsWith('/api/')) {
          next();
          return;
        }

        try {
          if (pathname === '/api/indexnow') {
            await handleIndexNowRequest({
              req,
              res,
              expectedPassword: adminPassword,
              tokenOverride: blobToken,
            });
            return;
          }
          if (pathname === '/api/projects') {
            await handleLocalCollection(req, res, {
              kind: 'latest',
              filePath: manifestPath,
              normalizer: normalizeProjectsList,
              readCloud: readCloudProjects,
              writeCloud: writeCloudProjects,
            });
            return;
          }

          if (pathname === '/api/showcase-projects') {
            await handleLocalCollection(req, res, {
              kind: 'showcase',
              filePath: showcaseManifestPath,
              normalizer: normalizeShowcaseList,
              readCloud: readCloudShowcaseProjects,
              writeCloud: writeCloudShowcaseProjects,
            });
            return;
          }

          if (pathname === '/api/service-images') {
            if (req.method === 'GET' || req.method === 'HEAD') {
              if (blobToken) {
                try {
                  const cloud = await readCloudServiceImages(blobToken);
                  if (cloud.initialized && cloud.images) {
                    sendJson(res, 200, cloud);
                    return;
                  }
                } catch {
                  // Fallback to local service-images.json
                }
              }
              try {
                const raw = await fs.readFile(serviceImagesPath, 'utf8');
                const diskImages = normalizeServiceImagesMap(JSON.parse(raw));
                sendJson(res, 200, {
                  images: diskImages,
                  initialized: Boolean(diskImages.architecture || diskImages.interiors || diskImages.vastu),
                  cloudConfigured: Boolean(blobToken),
                });
              } catch {
                sendJson(res, 200, { images: null, initialized: false, cloudConfigured: Boolean(blobToken) });
              }
              return;
            }

            if (req.method === 'PUT' || req.method === 'POST') {
              if (!isAdminAuthorized(req, adminPassword)) {
                sendJson(res, 401, { error: 'Unauthorized admin request' });
                return;
              }
              const body = await readRequestJson(req);
              if (!body || !body.images || typeof body.images !== 'object') {
                sendJson(res, 400, { error: 'Invalid service images payload' });
                return;
              }
              const normalized = normalizeServiceImagesMap(body.images);
              await fs.mkdir(publicDir, { recursive: true });
              await fs.writeFile(serviceImagesPath, JSON.stringify(normalized, null, 2), 'utf8');
              if (blobToken) {
                const saved = await writeCloudServiceImages(normalized, blobToken);
                sendJson(res, 200, {
                  images: saved.images,
                  initialized: true,
                  cloudConfigured: true,
                });
                return;
              }
              sendJson(res, 200, {
                images: normalized,
                initialized: true,
                cloudConfigured: false,
              });
              return;
            }
          }

          if (pathname === '/api/blogs') {
            const ghOpts = {
              githubToken,
              githubRepo: env.GITHUB_REPO || process.env.GITHUB_REPO,
              githubBranch: env.GITHUB_BRANCH || process.env.GITHUB_BRANCH,
              deployHooks: env.VERCEL_DEPLOY_HOOK_URL || process.env.VERCEL_DEPLOY_HOOK_URL,
            };
            const ghConfig = getGitHubConfig(ghOpts);
            const deployHookConfigured = getDeployHookUrls(ghOpts).length > 0;
            const includeDrafts =
              req.url.includes('includeDrafts=1') && isAdminAuthorized(req, adminPassword);

            if (req.method === 'GET' || req.method === 'HEAD') {
              if (blobToken) {
                try {
                  const cloud = await readCloudBlogs(blobToken, { bypassCache: includeDrafts });
                  if (cloud.initialized && Array.isArray(cloud.posts) && cloud.posts.length > 0) {
                    const posts = includeDrafts
                      ? cloud.posts
                      : cloud.posts.filter((p) => p?.status !== 'draft');
                    sendJson(res, 200, {
                      ...cloud,
                      posts,
                      githubConfigured: ghConfig.configured,
                      deployHookConfigured,
                    });
                    return;
                  }
                } catch {
                  // Fallback to local blogs.json
                }
              }
              try {
                const raw = await fs.readFile(blogsPath, 'utf8');
                const diskBlogs = normalizeBlogsPayload(JSON.parse(raw));
                const posts = includeDrafts
                  ? diskBlogs.posts
                  : diskBlogs.posts.filter((p) => p?.status !== 'draft');
                sendJson(res, 200, {
                  ...diskBlogs,
                  posts,
                  initialized: diskBlogs.posts.length > 0,
                  cloudConfigured: Boolean(blobToken),
                  githubConfigured: ghConfig.configured,
                  deployHookConfigured,
                });
              } catch {
                sendJson(res, 200, {
                  categories: ['Architecture', 'Interior Design', 'Vastu', 'Planning & BOQ'],
                  posts: [],
                  initialized: false,
                  cloudConfigured: Boolean(blobToken),
                  githubConfigured: ghConfig.configured,
                  deployHookConfigured,
                });
              }
              return;
            }

            if (req.method === 'PUT' || req.method === 'POST') {
              if (!isAdminAuthorized(req, adminPassword)) {
                sendJson(res, 401, { error: 'Unauthorized admin request' });
                return;
              }
              const body = await readRequestJson(req);
              if (!body || !Array.isArray(body.posts)) {
                sendJson(res, 400, { error: 'Invalid blogs payload' });
                return;
              }
              const result = await syncBlogsCollection({
                rawPayload: body,
                writeCloudFn: blobToken ? writeCloudBlogs : undefined,
                blobTokenOverride: blobToken,
                githubOptions: ghOpts,
                localDiskSyncFn: async ({ diskPayload, stagedFiles }) => {
                  if (Array.isArray(stagedFiles) && stagedFiles.length > 0) {
                    await fs.mkdir(projectsDir, { recursive: true });
                    await Promise.all(
                      stagedFiles.map(async (f) => {
                        const targetPath = path.resolve(process.cwd(), f.repoPath);
                        await fs.mkdir(path.dirname(targetPath), { recursive: true });
                        await fs.writeFile(targetPath, f.buffer);
                      })
                    );
                  }
                  await fs.mkdir(publicDir, { recursive: true });
                  await fs.writeFile(blogsPath, `${JSON.stringify(diskPayload, null, 2)}\n`, 'utf8');
                },
              });
              sendJson(res, 200, result);
              return;
            }
          }

          if (pathname === '/api/upload-token' && req.method === 'POST') {
            if (!isAdminAuthorized(req, adminPassword)) {
              sendJson(res, 401, { error: 'Unauthorized admin request' });
              return;
            }
            if (!blobToken) {
              sendJson(res, 503, { error: 'Cloud token unavailable locally; use /api/upload-image' });
              return;
            }
            const body = await readRequestJson(req);
            const tokenResult = await createClientImageUploadToken({
              id: body?.id,
              contentType: body?.contentType,
              fileName: body?.fileName,
              tokenOverride: blobToken,
            });
            sendJson(res, 200, tokenResult);
            return;
          }

          if (pathname === '/api/upload-image' && req.method === 'POST') {
            if (!isAdminAuthorized(req, adminPassword)) {
              sendJson(res, 401, { error: 'Unauthorized admin request' });
              return;
            }
            const payload = await extractImagePayload(req);
            if (!payload.buffer?.length) {
              sendJson(res, 400, { error: 'Empty image upload' });
              return;
            }
            const uploaded = await saveImageToDiskAndCloud(payload);
            sendJson(res, 200, uploaded);
            return;
          }

          if (pathname === '/api/dev-migrate-image' && req.method === 'POST') {
            if (blobToken && !isAdminAuthorized(req, adminPassword)) {
              const cloud = await readCloudProjects(blobToken);
              if (cloud.initialized) {
                sendJson(res, 409, { error: 'Cloud projects already initialized' });
                return;
              }
            }
            const payload = await extractImagePayload(req);
            if (!payload.buffer?.length) {
              sendJson(res, 400, { error: 'Empty image payload' });
              return;
            }
            const uploaded = await saveImageToDiskAndCloud(payload);
            sendJson(res, 200, uploaded);
            return;
          }

          if (pathname === '/api/dev-migrate-complete' && req.method === 'POST') {
            if (blobToken && !isAdminAuthorized(req, adminPassword)) {
              const cloud = await readCloudProjects(blobToken);
              if (cloud.initialized) {
                sendJson(res, 409, { error: 'Cloud projects already initialized' });
                return;
              }
            }
            const body = await readRequestJson(req);
            const cloudProjects = normalizeProjectsList(body?.cloudProjects || []);
            const localProjects = normalizeProjectsList(body?.localProjects || cloudProjects);
            await writeDiskManifest(localProjects);
            if (blobToken) {
              const saved = await writeCloudProjects(cloudProjects, blobToken);
              sendJson(res, 200, {
                ok: true,
                projects: saved.projects,
                initialized: true,
                cloudConfigured: true,
              });
              return;
            }
            sendJson(res, 200, {
              ok: true,
              projects: localProjects,
              initialized: true,
              cloudConfigured: false,
            });
            return;
          }

          sendJson(res, 404, { error: 'Unknown API route' });
        } catch (err) {
          const status = err?.statusCode || 500;
          sendJson(res, status, {
            error: err?.message || 'Local sync error',
            ...(err?.code ? { code: err.code } : {}),
          });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), createLocalProjectSyncPlugin(env)],
    build: {
      cssCodeSplit: true,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('node_modules/three') || id.includes('node_modules\\three')) {
              return 'vendor-three';
            }
            if (id.includes('node_modules/@vercel/blob') || id.includes('node_modules\\@vercel\\blob')) {
              return 'vendor-blob';
            }
            if (
              id.includes('node_modules/react') ||
              id.includes('node_modules\\react') ||
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules\\react-dom')
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
  };
});
