import { useState, useEffect, useCallback, useRef } from 'react';
import {
  clearStoredAdminSession,
  deduplicateProjects,
  exportProjectsSyncFile,
  fetchCloudProjectsState,
  getStoredAdminPassword,
  isAdminSessionActive,
  parseProjectsSyncFile,
  readImageFileExact,
  setStoredAdminSession,
  uploadProjectFile,
  verifyAdminCredentials,
} from '../data/latestProjectsStore';
import { extractImagesFromClipboardData } from '../data/showcaseProjectsStore';
import ShowcaseProjectBuilder from './ShowcaseProjectBuilder';
import ServiceImagesManager from './ServiceImagesManager';
import BlogsAdminManager from './BlogsAdminManager';
import SeoOffpageManager from './SeoOffpageManager';

function getVisibleCount(width) {
  if (width >= 1024) return 4;
  if (width >= 640) return 2;
  return 1;
}

export default function AdminDashboard({
  projects,
  showcaseProjects = [],
  serviceImages,
  blogState,
  onUpdateProjects,
  onUpdateShowcaseProjects,
  onRefreshShowcaseProjects,
  onRefreshBlogs,
  onUpdateServiceImages,
  onUpdateBlogs,
  onBackHome,
  onViewLatestSection,
  onViewShowcaseSection,
  onViewProjectDetail,
  onViewServicesSection,
  onViewBlogsPage,
  onViewBlogArticle,
}) {
  const [isVerified, setIsVerified] = useState(() => isAdminSessionActive());
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window === 'undefined') return 'showcase';
    const hash = window.location.hash.toLowerCase();
    if (hash === '#admin-blogs') return 'blogs';
    if (hash === '#admin-seo') return 'seo';
    return 'showcase';
  });

  const [email, setEmail] = useState('abhimanyu@efivestudio.in');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState('');

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudStatus, setCloudStatus] = useState('checking');
  const [statusMessage, setStatusMessage] = useState('');

  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCount(window.innerWidth) : 4
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [withTransition, setWithTransition] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const fileInputRef = useRef(null);
  const importInputRef = useRef(null);
  const touchStartX = useRef(0);

  const count = projects.length;
  const canSlide = count > visibleCount;

  useEffect(() => {
    const onResize = () => {
      setVisibleCount(getVisibleCount(window.innerWidth));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setWithTransition(false);
    setSlideIndex(0);
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setWithTransition(true));
    });
    return () => cancelAnimationFrame(id);
  }, [count, visibleCount]);

  const handleNext = useCallback(() => {
    if (!canSlide) return;
    setWithTransition(true);
    setSlideIndex((prev) => (prev >= count ? count : prev + 1));
  }, [canSlide, count]);

  const handlePrev = useCallback(() => {
    if (!canSlide) return;
    if (slideIndex <= 0) {
      setWithTransition(false);
      setSlideIndex(count);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
          setSlideIndex(count - 1);
        });
      });
    } else {
      setWithTransition(true);
      setSlideIndex((prev) => prev - 1);
    }
  }, [canSlide, count, slideIndex]);

  useEffect(() => {
    if (!isVerified || !canSlide || isPaused) return;
    const timer = setInterval(() => {
      handleNext();
    }, 2600);
    return () => clearInterval(timer);
  }, [isVerified, canSlide, isPaused, handleNext]);

  const handleTransitionEnd = () => {
    if (!canSlide) return;
    if (slideIndex >= count) {
      setWithTransition(false);
      setSlideIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setWithTransition(true));
      });
    }
  };

  useEffect(() => {
    if (!isVerified) return;
    let active = true;
    fetchCloudProjectsState().then((state) => {
      if (!active) return;
      if (!state.ok) {
        setCloudStatus('offline');
      } else if (state.cloudConfigured && (state.initialized || count === 0)) {
        setCloudStatus('synced');
      } else if (count > 0) {
        setCloudStatus('pending');
      } else {
        setCloudStatus(state.cloudConfigured ? 'synced' : 'offline');
      }
    });
    return () => {
      active = false;
    };
  }, [isVerified, count]);

  const handleApiError = useCallback((err, fallbackMsg) => {
    if (err?.message === 'ADMIN_UNAUTHORIZED') {
      clearStoredAdminSession();
      setIsVerified(false);
      setAuthError('Admin session expired. Please verify password again to sync changes.');
      return;
    }
    setCloudStatus('error');
    setStatusMessage(err?.message || fallbackMsg || 'Unable to sync with cloud storage.');
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (verifyAdminCredentials(email, password)) {
      setStoredAdminSession(password);
      setIsVerified(true);
      setAuthError('');
      void onRefreshShowcaseProjects?.({ includeDrafts: true, password });
      void onRefreshBlogs?.({ includeDrafts: true, password, force: true });
    } else {
      setAuthError('Invalid admin email or password. Please verify your credentials.');
    }
  };

  const handleSignOut = () => {
    clearStoredAdminSession();
    setIsVerified(false);
    setPassword('');
    setStatusMessage('');
  };

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      setStatusMessage('Please choose valid image files (JPG, PNG, WebP).');
      return;
    }

    setIsUploading(true);
    setStatusMessage('Checking for duplicates...');
    try {
      const added = [];
      const rawFileMap = new Map();
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const image = await readImageFileExact(file);
        const id = `proj-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`;
        rawFileMap.set(id, file);
        added.push({
          id,
          title: `Latest Project ${String(projects.length + i + 1).padStart(2, '0')}`,
          image,
          isSample: false,
        });
      }

      const { uniqueProjects } = await deduplicateProjects([...projects, ...added]);
      const existingIds = new Set(projects.map((p) => p.id));
      const newlyAddedUnique = uniqueProjects.filter((p) => !existingIds.has(p.id));
      const existingUnique = uniqueProjects.filter((p) => existingIds.has(p.id));
      const skippedCount = added.length - newlyAddedUnique.length;

      if (newlyAddedUnique.length === 0) {
        setStatusMessage(
          `All ${skippedCount} selected image${skippedCount === 1 ? ' is already' : 's are already'} in "Our Latest Project" (duplicates skipped).`
        );
        return;
      }

      const activePassword = getStoredAdminPassword() || password;
      const uploadedUnique = [];
      for (let i = 0; i < newlyAddedUnique.length; i += 1) {
        const item = newlyAddedUnique[i];
        const rawFile = rawFileMap.get(item.id);
        setStatusMessage(
          `Uploading image ${i + 1} of ${newlyAddedUnique.length} to cloud storage...`
        );
        const cloudUrl = await uploadProjectFile({
          fileOrDataUrl: rawFile || item.image,
          id: item.id,
          password: activePassword,
          fileName: rawFile?.name || `${item.id}.jpg`,
        });
        uploadedUnique.push({
          id: item.id,
          title: item.title,
          image: cloudUrl,
          isSample: false,
        });
      }

      setStatusMessage('Saving updated gallery to GitHub & Vercel...');
      const nextList = [...uploadedUnique, ...existingUnique];
      const saveResult = await onUpdateProjects(nextList, activePassword);
      setCloudStatus('synced');
      if (saveResult?.githubSynced) {
        const shortSha = saveResult.githubCommitSha ? ` (${saveResult.githubCommitSha.slice(0, 7)})` : '';
        setStatusMessage(
          `Uploaded ${uploadedUnique.length} unique ${uploadedUnique.length === 1 ? 'image' : 'images'}` +
            (skippedCount > 0 ? ` (skipped ${skippedCount} duplicate${skippedCount === 1 ? '' : 's'})` : '') +
            ` — pushed to GitHub${shortSha} & hosting on Vercel now.`
        );
      } else {
        setStatusMessage(
          `Uploaded ${uploadedUnique.length} unique ${uploadedUnique.length === 1 ? 'image' : 'images'}` +
            (skippedCount > 0 ? ` (skipped ${skippedCount} duplicate${skippedCount === 1 ? '' : 's'})` : '') +
            ' — live on website now.'
        );
      }
    } catch (err) {
      handleApiError(err, 'Some images failed to upload to cloud storage. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleMove = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    try {
      await onUpdateProjects(copy, getStoredAdminPassword() || password);
      setCloudStatus('synced');
    } catch (err) {
      handleApiError(err, 'Could not save photo order to cloud.');
    }
  };

  const handleDelete = async (id) => {
    const next = projects.filter((p) => p.id !== id);
    try {
      await onUpdateProjects(next, getStoredAdminPassword() || password);
      setCloudStatus('synced');
    } catch (err) {
      handleApiError(err, 'Could not delete photo from cloud.');
    }
  };

  const handleRemoveDuplicates = async () => {
    const { uniqueProjects, removedCount } = await deduplicateProjects(projects);
    if (removedCount > 0) {
      try {
        await onUpdateProjects(uniqueProjects, getStoredAdminPassword() || password);
        setCloudStatus('synced');
        setStatusMessage(`Removed ${removedCount} duplicate image${removedCount === 1 ? '' : 's'} and synced to cloud.`);
      } catch (err) {
        handleApiError(err, 'Could not sync deduplicated gallery to cloud.');
      }
    } else {
      setStatusMessage('No duplicate images found — all project photos are unique.');
    }
  };

  const handleManualCloudSync = async () => {
    setIsSyncing(true);
    setStatusMessage('Syncing all gallery photos to Vercel Cloud Storage...');
    try {
      await onUpdateProjects(projects, getStoredAdminPassword() || password);
      setCloudStatus('synced');
      setStatusMessage(`Synced ${projects.length} project image(s) to Vercel Cloud — visible on all devices.`);
    } catch (err) {
      handleApiError(err, 'Failed to sync gallery to Vercel Cloud.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleImportSync = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsSyncing(true);
    setStatusMessage('Importing and uploading images to Vercel Cloud Storage...');
    try {
      const imported = await parseProjectsSyncFile(file);
      const { uniqueProjects } = await deduplicateProjects([...imported, ...projects]);
      await onUpdateProjects(uniqueProjects, getStoredAdminPassword() || password);
      setCloudStatus('synced');
      setStatusMessage(`Imported and synced ${uniqueProjects.length} project image(s) to Vercel Cloud.`);
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        handleApiError(err);
      } else {
        setStatusMessage(err?.message || 'Invalid sync file. Please select latest-projects.json exported from Admin.');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  if (!isVerified) {
    return (
      <div className="admin-page">
        <section className="admin-auth-section">
          <div className="admin-auth-bg" />
          <div className="container admin-auth-container">
            <button type="button" className="calc-back-btn admin-back-top" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Efive Studio
            </button>

            <div className="admin-login-card">
              <div className="admin-login-badge">
                <i className="fa fa-shield-alt" /> Admin Verification
              </div>
              <h1>
                Our Latest <em>Project</em>
              </h1>
              <p className="admin-login-sub">
                Sign in with the studio administrator account to upload and manage your project images directly from your
                computer or drive.
              </p>

              {authError && (
                <div className="admin-error-box" role="alert">
                  <i className="fa fa-exclamation-triangle" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="admin-login-form">
                <div className="admin-field">
                  <label htmlFor="adminEmail">Admin Email</label>
                  <div className="admin-input-wrap">
                    <i className="fa fa-envelope" />
                    <input
                      id="adminEmail"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="abhimanyu@efivestudio.in"
                      required
                    />
                  </div>
                </div>

                <div className="admin-field">
                  <label htmlFor="adminPassword">Admin Password</label>
                  <div className="admin-input-wrap">
                    <i className="fa fa-lock" />
                    <input
                      id="adminPassword"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      required
                    />
                    <button
                      type="button"
                      className="admin-eye-btn"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((s) => !s)}
                    >
                      <i className={`fa ${showPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn-gold btn-full">
                  Verify &amp; Open Upload Dashboard <i className="fa fa-arrow-right" />
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const displayItems = canSlide
    ? [...projects, ...projects.slice(0, visibleCount)]
    : projects;
  const normalizedDot = count > 0 ? slideIndex % count : 0;

  return (
    <div className="admin-page">
      {/* Top Dark Header */}
      <section className="admin-hero">
        <div className="admin-hero-bg" />
        <div className="container admin-hero-inner">
          <div className="calc-top-bar">
            <button type="button" className="calc-back-btn" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Website
            </button>

            <div className="admin-header-pills">
              <span className="admin-verified-pill">
                <i className="fa fa-check-circle" /> abhimanyu@efivestudio.in
              </span>
              <button type="button" className="calc-back-btn" onClick={onViewShowcaseSection || onViewLatestSection}>
                <i className="fa fa-eye" /> View Our Latest Project
              </button>
              <button type="button" className="admin-logout-btn" onClick={handleSignOut}>
                <i className="fa fa-sign-out-alt" /> Sign Out
              </button>
            </div>
          </div>

          <div className="admin-hero-copy">
            <span className="section-label light">
              {activeTab === 'blogs'
                ? 'Admin Dashboard · Blog Manager'
                : activeTab === 'seo'
                  ? 'Admin Dashboard · SEO & Off-Page Kit'
                  : activeTab === 'services'
                    ? 'Admin Dashboard · Core Services'
                    : activeTab === 'latest'
                      ? 'Admin Dashboard · Studio Media Pool'
                      : 'Admin Dashboard · Our Latest Project'}
            </span>
            <h1 className="calc-hero-title">
              {activeTab === 'blogs' ? (
                <>
                  Blog Images &amp; <em>Descriptions</em>
                </>
              ) : activeTab === 'seo' ? (
                <>
                  SEO &amp; Off-Page <em>Growth Kit</em>
                </>
              ) : activeTab === 'services' ? (
                <>
                  Core Services <em>Images</em>
                </>
              ) : activeTab === 'latest' ? (
                <>
                  Studio Media <em>Pool</em>
                </>
              ) : (
                <>
                  Our Latest <em>Project</em>
                </>
              )}
            </h1>
            <p className="calc-hero-sub">
              {activeTab === 'blogs'
                ? 'Publish unlimited studio blog articles with cover & gallery photos, editable descriptions, Draft & Live controls — publishing syncs to Vercel, commits directly to GitHub, and updates live at /blogs/<slug>.'
                : activeTab === 'seo'
                  ? 'Ping IndexNow, copy verified NAP & Sitemap/RSS links, and execute GMB, SMO, SBM, Directory, Image, Classified & Web 2.0 backlinks.'
                  : 'Build organized projects (Project 01, Project 02, Project 05...) — every new project you publish automatically appears FIRST (#1) on screen, shifting earlier projects behind it, with full Project Details and manual arrow & thumbnail controls.'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Dashboard Workspace */}
      <section className="admin-workspace">
        <div className="container lp-container">
          <div className="admin-shell">
            <aside className="admin-side-rail" aria-label="Admin dashboard navigation">
              <div className="admin-rail-header">Studio Admin</div>
              <div className="admin-rail-nav" role="tablist" aria-label="Admin workspace mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'showcase'}
                  className={`admin-rail-btn ${activeTab === 'showcase' ? 'active' : ''}`}
                  onClick={() => setActiveTab('showcase')}
                >
                  <span className="admin-rail-icon">
                    <i className="fa fa-layer-group" />
                  </span>
                  <span className="admin-rail-copy">
                    <strong>Projects</strong>
                    <small>{showcaseProjects.length} Portfolios</small>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'services'}
                  className={`admin-rail-btn ${activeTab === 'services' ? 'active' : ''}`}
                  onClick={() => setActiveTab('services')}
                >
                  <span className="admin-rail-icon">
                    <i className="fa fa-drafting-compass" />
                  </span>
                  <span className="admin-rail-copy">
                    <strong>Services</strong>
                    <small>3 Cover Images</small>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'blogs'}
                  className={`admin-rail-btn ${activeTab === 'blogs' ? 'active' : ''}`}
                  onClick={() => setActiveTab('blogs')}
                >
                  <span className="admin-rail-icon">
                    <i className="fa fa-newspaper" />
                  </span>
                  <span className="admin-rail-copy">
                    <strong>Blog</strong>
                    <small>{blogState?.posts?.length || 0} Images &amp; Posts</small>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'seo'}
                  className={`admin-rail-btn ${activeTab === 'seo' ? 'active' : ''}`}
                  onClick={() => setActiveTab('seo')}
                >
                  <span className="admin-rail-icon">
                    <i className="fa fa-globe" />
                  </span>
                  <span className="admin-rail-copy">
                    <strong>SEO &amp; Off-Page</strong>
                    <small>Sitemap, GMB &amp; Backlinks</small>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'latest'}
                  className={`admin-rail-btn ${activeTab === 'latest' ? 'active' : ''}`}
                  onClick={() => setActiveTab('latest')}
                >
                  <span className="admin-rail-icon">
                    <i className="fa fa-images" />
                  </span>
                  <span className="admin-rail-copy">
                    <strong>Media Pool</strong>
                    <small>{count} Photos</small>
                  </span>
                </button>
              </div>
            </aside>

            <div className="admin-shell-content">

          {activeTab === 'showcase' ? (
            <ShowcaseProjectBuilder
              showcaseProjects={showcaseProjects}
              existingLibrary={projects}
              passwordFallback={password}
              onSaveShowcaseProjects={onUpdateShowcaseProjects}
              onViewShowcaseSection={onViewShowcaseSection || onViewLatestSection}
              onViewProjectDetail={onViewProjectDetail}
              onAuthError={() => {
                clearStoredAdminSession();
                setIsVerified(false);
                setAuthError('Admin session expired. Please verify password again to sync changes.');
              }}
            />
          ) : activeTab === 'services' ? (
            <ServiceImagesManager
              serviceImages={serviceImages}
              passwordFallback={password}
              onSaveServiceImages={onUpdateServiceImages}
              onViewServicesSection={onViewServicesSection}
              onAuthError={() => {
                clearStoredAdminSession();
                setIsVerified(false);
                setAuthError('Admin session expired. Please verify password again to sync changes.');
              }}
            />
          ) : activeTab === 'blogs' ? (
            <BlogsAdminManager
              blogState={blogState}
              existingLibrary={projects}
              passwordFallback={password}
              onSaveBlogs={onUpdateBlogs}
              onViewBlogsPage={onViewBlogsPage}
              onViewBlogArticle={onViewBlogArticle}
              onAuthError={() => {
                clearStoredAdminSession();
                setIsVerified(false);
                setAuthError('Admin session expired. Please verify password again to sync changes.');
              }}
            />
          ) : activeTab === 'seo' ? (
            <SeoOffpageManager
              blogState={blogState}
              passwordFallback={password}
              onAuthError={() => {
                clearStoredAdminSession();
                setIsVerified(false);
                setAuthError('Admin session expired. Please verify password again to sync changes.');
              }}
            />
          ) : (
            <>
              {/* Upload Panel */}
              <div className="admin-upload-panel">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="team-file-input"
                  aria-label="Upload project images"
                  onChange={(e) => {
                    processFiles(e.target.files);
                    e.target.value = '';
                  }}
                />

                <div
                  role="button"
                  tabIndex={0}
                  className={`admin-dropzone ${isDragging ? 'dragging' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onPaste={(e) => {
                    const files = extractImagesFromClipboardData(e.clipboardData);
                    if (files.length > 0) {
                      e.preventDefault();
                      processFiles(files);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    processFiles(e.dataTransfer.files);
                  }}
                >
                  <div className="admin-dropzone-icon">
                    <i className={`fa ${isUploading ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`} />
                  </div>
                  <h3>{isUploading ? 'Uploading Project Images...' : 'Upload Images for Our Latest Project'}</h3>
                  <p>
                    Click here to browse Desktop / Downloads / Drive folders, paste copied photos (Ctrl+V), or drag &amp;
                    drop multiple images at once.
                  </p>
                  <span className="admin-browse-pill">
                    <i className="fa fa-folder-open" /> Browse &amp; Upload Photos
                  </span>
                </div>

                {statusMessage && (
                  <div className="admin-status-banner">
                    <i className="fa fa-check-circle" />
                    <span>{statusMessage}</span>
                    <button type="button" onClick={onViewLatestSection}>
                      Preview on Site →
                    </button>
                  </div>
                )}
              </div>

          {/* Active 4-Column Sliding Gallery */}
          <div className="admin-gallery-header">
            <div>
              <h2>
                Our Latest Project <span>({count})</span>
              </h2>
              <p>
                {cloudStatus === 'synced'
                  ? 'Photos are synced to Vercel Cloud Storage and visible live on all devices.'
                  : cloudStatus === 'pending'
                    ? 'Local photos detected — click Sync to Cloud (or reload localhost) to publish to Vercel.'
                    : 'Photos upload directly to Vercel Cloud Storage and appear live for all visitors.'}
              </p>
            </div>
            <div className="admin-gallery-tools">
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="team-file-input"
                onChange={handleImportSync}
              />
              {count > 0 && (
                <button
                  type="button"
                  className="admin-tool-btn"
                  onClick={handleManualCloudSync}
                  disabled={isSyncing || isUploading}
                >
                  <i className={`fa ${isSyncing ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`} />{' '}
                  {isSyncing ? 'Syncing...' : 'Sync to Cloud'}
                </button>
              )}
              <button
                type="button"
                className="admin-tool-btn"
                onClick={() => importInputRef.current?.click()}
                disabled={isSyncing || isUploading}
              >
                <i className="fa fa-file-import" /> Import Sync File
              </button>
              {count > 0 && (
                <button
                  type="button"
                  className="admin-tool-btn"
                  onClick={() => {
                    exportProjectsSyncFile(projects);
                    setStatusMessage('Exported latest-projects.json backup file.');
                  }}
                >
                  <i className="fa fa-download" /> Export Sync File
                </button>
              )}
              {count > 1 && (
                <button type="button" className="admin-tool-btn" onClick={handleRemoveDuplicates}>
                  <i className="fa fa-clone" /> Remove Duplicates
                </button>
              )}
            </div>
          </div>

          {count === 0 ? (
            <div className="lp-empty-state">
              <i className="fa fa-images" />
              <h3>No Images in Our Latest Project</h3>
              <p>Use the upload box above to add project images from your computer.</p>
            </div>
          ) : (
            <>
              <div
                className="lp-viewport"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={(e) => {
                  setIsPaused(true);
                  touchStartX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  const diff = touchStartX.current - e.changedTouches[0].clientX;
                  if (Math.abs(diff) > 40) {
                    diff > 0 ? handleNext() : handlePrev();
                  }
                  setIsPaused(false);
                }}
              >
                <div
                  className={`lp-track ${!canSlide ? 'lp-track--static' : ''}`}
                  style={{
                    '--lp-visible': visibleCount,
                    transform: canSlide
                      ? `translateX(calc(-${slideIndex} * ((100% + var(--lp-gap)) / var(--lp-visible))))`
                      : 'none',
                    transition: withTransition
                      ? 'transform 1.15s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                      : 'none',
                  }}
                  onTransitionEnd={handleTransitionEnd}
                >
                  {displayItems.map((item, idx) => {
                    const realIndex = idx % count;
                    return (
                      <article key={`${item.id}-${idx}`} className="lp-card lp-card--full admin-photo-card">
                        <div className="lp-card-media lp-card-media--full">
                          <img src={item.image} alt={`Uploaded Project ${realIndex + 1}`} />
                          <span className="admin-item-order">#{String(realIndex + 1).padStart(2, '0')}</span>
                          <div className="admin-photo-overlay-actions">
                            <button
                              type="button"
                              title="Move Left"
                              disabled={realIndex === 0}
                              onClick={() => handleMove(realIndex, -1)}
                            >
                              <i className="fa fa-arrow-left" />
                            </button>
                            <button
                              type="button"
                              title="Move Right"
                              disabled={realIndex === count - 1}
                              onClick={() => handleMove(realIndex, 1)}
                            >
                              <i className="fa fa-arrow-right" />
                            </button>
                            <button
                              type="button"
                              className="danger"
                              title="Remove Photo"
                              onClick={() => handleDelete(item.id)}
                            >
                              <i className="fa fa-trash-alt" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              <div className="lp-controls-bar">
                <button
                  type="button"
                  className="lp-nav-btn"
                  aria-label="Slide Left"
                  onClick={handlePrev}
                  disabled={!canSlide}
                >
                  <i className="fa fa-chevron-left" />
                </button>

                <div className="lp-indicators">
                  <div className="lp-dots">
                    {projects.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`lp-dot ${normalizedDot === idx ? 'active' : ''}`}
                        aria-label={`Project ${idx + 1}`}
                        onClick={() => {
                          if (!canSlide) return;
                          setWithTransition(true);
                          setSlideIndex(idx);
                        }}
                      />
                    ))}
                  </div>
                  <span className="lp-counter">
                    {String(normalizedDot + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
                  </span>
                  {canSlide && (
                    <button
                      type="button"
                      className="lp-pause-btn"
                      onClick={() => setIsPaused((p) => !p)}
                      aria-label={isPaused ? 'Resume auto-slide' : 'Pause auto-slide'}
                    >
                      <i className={`fa ${isPaused ? 'fa-play' : 'fa-pause'}`} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="lp-nav-btn"
                  aria-label="Slide Right"
                  onClick={handleNext}
                  disabled={!canSlide}
                >
                  <i className="fa fa-chevron-right" />
                </button>
              </div>
            </>
          )}
            </>
          )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
