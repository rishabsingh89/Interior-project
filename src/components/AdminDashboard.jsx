import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ADMIN_SESSION_KEY,
  deduplicateProjects,
  exportProjectsSyncFile,
  parseProjectsSyncFile,
  readImageFileExact,
  verifyAdminCredentials,
} from '../data/latestProjectsStore';

function getVisibleCount(width) {
  if (width >= 1024) return 4;
  if (width >= 640) return 2;
  return 1;
}

export default function AdminDashboard({
  projects,
  onUpdateProjects,
  onBackHome,
  onViewLatestSection,
}) {
  const [isVerified, setIsVerified] = useState(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [email, setEmail] = useState('abhimanyu@efivestudio.in');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState('');

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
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

  const handleLogin = (e) => {
    e.preventDefault();
    if (verifyAdminCredentials(email, password)) {
      setIsVerified(true);
      setAuthError('');
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      } catch {
        // ignore storage errors
      }
    } else {
      setAuthError('Invalid admin email or password. Please verify your credentials.');
    }
  };

  const handleSignOut = () => {
    setIsVerified(false);
    setPassword('');
    setStatusMessage('');
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      setStatusMessage('Please choose valid image files (JPG, PNG, WebP).');
      return;
    }

    setIsUploading(true);
    setStatusMessage('');
    try {
      const added = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const image = await readImageFileExact(file);
        added.push({
          id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: `Latest Project ${String(projects.length + i + 1).padStart(2, '0')}`,
          image,
          isSample: false,
        });
      }

      // Deduplicate keeping existing projects and skipping duplicates within/against existing
      const { uniqueProjects } = await deduplicateProjects([...projects, ...added]);
      const existingIds = new Set(projects.map((p) => p.id));
      const newlyAddedUnique = uniqueProjects.filter((p) => !existingIds.has(p.id));
      const existingUnique = uniqueProjects.filter((p) => existingIds.has(p.id));
      const skippedCount = added.length - newlyAddedUnique.length;

      const nextList = [...newlyAddedUnique, ...existingUnique];
      await onUpdateProjects(nextList);
      setStatusMessage(
        newlyAddedUnique.length > 0
          ? `Uploaded ${newlyAddedUnique.length} unique ${newlyAddedUnique.length === 1 ? 'image' : 'images'}` +
            (skippedCount > 0 ? ` (skipped ${skippedCount} duplicate${skippedCount === 1 ? '' : 's'})` : '') +
            ` to "Our Latest Project".`
          : `All ${skippedCount} selected image${skippedCount === 1 ? ' is already' : 's are already'} in "Our Latest Project" (duplicates skipped).`
      );
    } catch {
      setStatusMessage('Some files could not be read. Please try again.');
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
    await onUpdateProjects(copy);
  };

  const handleDelete = async (id) => {
    const next = projects.filter((p) => p.id !== id);
    await onUpdateProjects(next);
  };

  const handleRemoveDuplicates = async () => {
    const { uniqueProjects, removedCount } = await deduplicateProjects(projects);
    if (removedCount > 0) {
      await onUpdateProjects(uniqueProjects);
      setStatusMessage(`Removed ${removedCount} duplicate image${removedCount === 1 ? '' : 's'}.`);
    } else {
      setStatusMessage('No duplicate images found — all project photos are unique.');
    }
  };

  const handleImportSync = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await parseProjectsSyncFile(file);
      const { uniqueProjects } = await deduplicateProjects([...imported, ...projects]);
      await onUpdateProjects(uniqueProjects);
      setStatusMessage(`Imported ${uniqueProjects.length} project image(s) successfully.`);
    } catch {
      setStatusMessage('Invalid sync file. Please select latest-projects.json exported from Admin.');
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
              <button type="button" className="calc-back-btn" onClick={onViewLatestSection}>
                <i className="fa fa-eye" /> View Live Carousel
              </button>
              <button type="button" className="admin-logout-btn" onClick={handleSignOut}>
                <i className="fa fa-sign-out-alt" /> Sign Out
              </button>
            </div>
          </div>

          <div className="admin-hero-copy">
            <span className="section-label light">Admin Dashboard · Gallery Manager</span>
            <h1 className="calc-hero-title">
              Our Latest <em>Project</em>
            </h1>
            <p className="calc-hero-sub">
              Upload project photographs straight from your Desktop, Downloads, or Drive folders. Photos display full
              frame in a 4-column row sliding smoothly from right to left.
            </p>
          </div>
        </div>
      </section>

      {/* Main Dashboard Workspace */}
      <section className="admin-workspace">
        <div className="container lp-container">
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
                Click here to open your Desktop / Downloads / Drive folders, or drag &amp; drop multiple images at once.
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
                Photos save in this browser. Export <code>latest-projects.json</code> to transfer between localhost &amp;
                Vercel, or place it in <code>public/</code> to publish for all visitors.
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
              <button
                type="button"
                className="admin-tool-btn"
                onClick={() => importInputRef.current?.click()}
              >
                <i className="fa fa-file-import" /> Import Sync File
              </button>
              {count > 0 && (
                <button
                  type="button"
                  className="admin-tool-btn"
                  onClick={() => {
                    exportProjectsSyncFile(projects);
                    setStatusMessage('Exported latest-projects.json — save in public/ or import on Vercel /admin.');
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
        </div>
      </section>
    </div>
  );
}
