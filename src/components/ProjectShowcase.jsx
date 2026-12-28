import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  getDistinctProjectName,
  getDynamicPublishedProjects,
  getShowcasePreviewFallback,
} from '../data/showcaseProjectsStore';
import AdaptiveProjectImage, { getAdaptiveStageStyle } from './AdaptiveProjectImage';

const WHATSAPP_NUMBER = '918690020072';
const STUDIO_EMAIL = 'abhimanyu@efivestudio.in';
const PROJECTS_PER_PAGE = 5;

export default function ProjectShowcase({ projects = [], previewMode = false, onOpenProjectDetail }) {
  const orderedProjects = useMemo(() => getDynamicPublishedProjects(projects), [projects]);

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownPage, setDropdownPage] = useState(0);
  const [focusedDropdownIdx, setFocusedDropdownIdx] = useState(0);
  const [slideTransition, setSlideTransition] = useState({
    prevIdx: null,
    dir: 'next',
    seq: 0,
  });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [stageNaturalRatio, setStageNaturalRatio] = useState(4 / 3);

  const dropdownWrapRef = useRef(null);
  const dropdownBtnRef = useRef(null);
  const optionRefs = useRef([]);
  const thumbsViewportRef = useRef(null);
  const thumbButtonRefs = useRef([]);
  const touchStartX = useRef(0);

  const projectCount = orderedProjects.length;
  const activeProjectIdx = useMemo(() => {
    if (projectCount === 0) return 0;
    const foundIdx = orderedProjects.findIndex((p) => p.id === selectedProjectId);
    return foundIdx >= 0 ? foundIdx : 0;
  }, [orderedProjects, selectedProjectId, projectCount]);

  const totalDropdownPages = Math.max(1, Math.ceil(projectCount / PROJECTS_PER_PAGE));
  const safeDropdownPage = Math.min(dropdownPage, totalDropdownPages - 1);
  const pageStart = safeDropdownPage * PROJECTS_PER_PAGE;
  const pageEnd = pageStart + PROJECTS_PER_PAGE;
  const visibleDropdownProjects = orderedProjects.slice(pageStart, pageEnd);

  const currentProject = projectCount > 0 ? orderedProjects[activeProjectIdx] : null;
  const images = currentProject?.images || [];
  const imageCount = images.length;
  const safePhotoIdx = imageCount > 0 ? activePhotoIdx % imageCount : 0;
  const currentHero = imageCount > 0 ? images[safePhotoIdx] : null;

  const firstProjectId = orderedProjects[0]?.id || '';

  // Automatically default to Project 01 (Latest) whenever initially loaded or a newer Project 01 is published
  useEffect(() => {
    if (firstProjectId) {
      setSelectedProjectId(firstProjectId);
      setActivePhotoIdx(0);
      setDropdownPage(0);
      setSlideTransition({ prevIdx: null, dir: 'next', seq: 0 });
      setContactOpen(false);
    }
  }, [firstProjectId]);

  const selectProjectById = useCallback((projectId) => {
    setSelectedProjectId(projectId);
    setActivePhotoIdx(0);
    setSlideTransition({ prevIdx: null, dir: 'next', seq: 0 });
    setContactOpen(false);
    setDropdownOpen(false);
  }, []);

  const toggleDropdown = useCallback(() => {
    setDropdownOpen((prev) => {
      const next = !prev;
      if (next) {
        setDropdownPage(Math.floor(activeProjectIdx / PROJECTS_PER_PAGE));
        setFocusedDropdownIdx(activeProjectIdx);
      }
      return next;
    });
  }, [activeProjectIdx]);

  // Outside click and Escape key close dropdown cleanly without shifting page layout
  useEffect(() => {
    if (!dropdownOpen) return undefined;
    setFocusedDropdownIdx(activeProjectIdx);
    setDropdownPage(Math.floor(activeProjectIdx / PROJECTS_PER_PAGE));

    const onPointerDown = (e) => {
      if (dropdownWrapRef.current && !dropdownWrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDropdownOpen(false);
        dropdownBtnRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dropdownOpen, activeProjectIdx]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const targetOption = optionRefs.current[focusedDropdownIdx];
    targetOption?.scrollIntoView({ block: 'nearest' });
  }, [dropdownOpen, focusedDropdownIdx, safeDropdownPage]);

  const handleDropdownTriggerKeyDown = (e) => {
    if (projectCount === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      if (!dropdownOpen) {
        e.preventDefault();
        setDropdownPage(Math.floor(activeProjectIdx / PROJECTS_PER_PAGE));
        setDropdownOpen(true);
        setFocusedDropdownIdx(activeProjectIdx);
        requestAnimationFrame(() => optionRefs.current[activeProjectIdx]?.focus());
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const lastIdx = projectCount - 1;
      setDropdownPage(Math.floor(lastIdx / PROJECTS_PER_PAGE));
      setDropdownOpen(true);
      setFocusedDropdownIdx(lastIdx);
      requestAnimationFrame(() => optionRefs.current[lastIdx]?.focus());
    }
  };

  const handleDropdownOptionKeyDown = (e) => {
    if (projectCount === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (focusedDropdownIdx + 1) % projectCount;
      setDropdownPage(Math.floor(next / PROJECTS_PER_PAGE));
      setFocusedDropdownIdx(next);
      requestAnimationFrame(() => optionRefs.current[next]?.focus());
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (focusedDropdownIdx - 1 + projectCount) % projectCount;
      setDropdownPage(Math.floor(prev / PROJECTS_PER_PAGE));
      setFocusedDropdownIdx(prev);
      requestAnimationFrame(() => optionRefs.current[prev]?.focus());
    } else if (e.key === 'Home') {
      e.preventDefault();
      setDropdownPage(0);
      setFocusedDropdownIdx(0);
      requestAnimationFrame(() => optionRefs.current[0]?.focus());
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = projectCount - 1;
      setDropdownPage(Math.floor(last / PROJECTS_PER_PAGE));
      setFocusedDropdownIdx(last);
      requestAnimationFrame(() => optionRefs.current[last]?.focus());
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const chosen = orderedProjects[focusedDropdownIdx];
      if (chosen) {
        selectProjectById(chosen.id);
        dropdownBtnRef.current?.focus();
      }
    } else if (e.key === 'Tab') {
      setDropdownOpen(false);
    }
  };

  const goToPhoto = useCallback(
    (targetIdx, explicitDir) => {
      if (imageCount <= 1) return;
      const normalized = ((targetIdx % imageCount) + imageCount) % imageCount;
      if (normalized === safePhotoIdx) return;
      const dir = explicitDir || (normalized > safePhotoIdx ? 'next' : 'prev');
      setSlideTransition((prev) => ({
        prevIdx: safePhotoIdx,
        dir,
        seq: prev.seq + 1,
      }));
      setActivePhotoIdx(normalized);
    },
    [imageCount, safePhotoIdx]
  );

  const handleAdvanceSlide = useCallback(() => {
    if (imageCount <= 1) return;
    goToPhoto(safePhotoIdx + 1, 'next');
  }, [imageCount, safePhotoIdx, goToPhoto]);

  const handlePrevSlide = useCallback(() => {
    if (imageCount <= 1) return;
    goToPhoto(safePhotoIdx - 1, 'prev');
  }, [imageCount, safePhotoIdx, goToPhoto]);

  // Preload immediate adjacent photos of the active project for zero-lag manual switching
  useEffect(() => {
    if (imageCount <= 1) return undefined;
    const nextUrl = images[(safePhotoIdx + 1) % imageCount]?.image;
    const prevUrl = images[(safePhotoIdx - 1 + imageCount) % imageCount]?.image;
    [nextUrl, prevUrl].filter(Boolean).forEach((url) => {
      const preloader = new Image();
      preloader.decoding = 'async';
      preloader.src = url;
    });
    return undefined;
  }, [imageCount, safePhotoIdx, images]);

  useEffect(() => {
    const viewport = thumbsViewportRef.current;
    const targetBtn = thumbButtonRefs.current[safePhotoIdx];
    if (!viewport || !targetBtn) return;
    if (viewport.scrollWidth <= viewport.clientWidth + 4) return;

    const targetLeft =
      targetBtn.offsetLeft - viewport.clientWidth / 2 + targetBtn.offsetWidth / 2;
    viewport.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [safePhotoIdx, activeProjectIdx, imageCount]);

  useEffect(() => {
    if (!lightboxOpen || imageCount === 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') handleAdvanceSlide();
      if (e.key === 'ArrowLeft') handlePrevSlide();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen, imageCount, handleAdvanceSlide, handlePrevSlide]);

  if (projectCount === 0) {
    if (previewMode) return null;
    return (
      <section id="latest-projects" className="section-pad ps-section">
        <div className="container ps-container">
          <div className="ps-section-header">
            <div>
              <span className="section-label">Selected Works</span>
              <h2 className="section-title ps-title">
                Our Latest <em>Project</em>
              </h2>
            </div>
          </div>
          <div className="lp-empty-state">
            <i className="fa fa-layer-group" />
            <h3>No Projects Published Yet</h3>
            <p>Upload photos inside Admin Dashboard to display Project 01 here.</p>
          </div>
        </div>
      </section>
    );
  }

  const prevPhoto =
    slideTransition.prevIdx !== null &&
    slideTransition.prevIdx !== safePhotoIdx &&
    images[slideTransition.prevIdx]
      ? images[slideTransition.prevIdx]
      : null;

  const projectTitle = currentProject.displayCode || currentProject.code || 'Project 01';
  const distinctName = getDistinctProjectName(currentProject);
  const projectDisplayName =
    distinctName && distinctName !== projectTitle
      ? `${projectTitle} — ${distinctName}`
      : projectTitle;
  const detailLocation = currentProject.location || 'Delhi NCR';
  const detailSize = currentProject.size || 'On Request';
  const detailType = currentProject.projectType || 'Architecture & Interior';
  const detailCategory = currentProject.category || 'Residential';
  const detailScope = currentProject.scope || currentProject.projectTitle || currentProject.subtitle || 'Design + Execution';

  const inquirySummary = [
    `Hello Efive Studio, I am interested in "${projectTitle}" from your portfolio.`,
    `• Location: ${detailLocation}`,
    `• Size: ${detailSize}`,
    `• Project Type: ${detailType}`,
    `• Category: ${detailCategory}`,
    `• Scope: ${detailScope}`,
    'Please share details and schedule a consultation.',
  ].join('\n');

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(inquirySummary)}`;
  const emailHref = `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(
    `Project Enquiry — ${projectTitle}`
  )}&body=${encodeURIComponent(inquirySummary)}`;

  const renderStageSlide = (photo, layerType) => {
    if (!photo) return null;
    const enterClass =
      layerType === 'active' && slideTransition.seq > 0 && prevPhoto
        ? slideTransition.dir === 'prev'
          ? 'is-entering-prev'
          : 'is-entering-next'
        : '';

    return (
      <div
        key={layerType === 'active' ? `active-${currentProject.id}-${safePhotoIdx}-${slideTransition.seq}` : `prev-${currentProject.id}-${slideTransition.prevIdx}`}
        className={`ps-stage-layer ${layerType === 'prev' ? 'is-underlay' : 'is-active'} ${enterClass}`}
      >
        <AdaptiveProjectImage
          src={photo.image}
          alt={photo.alt || currentProject.imageAlt || `${projectDisplayName} — ${photo.label || detailScope}`}
          className="ps-frame-img"
          variant="stage"
          decoding="async"
          onNaturalAspect={
            layerType === 'active'
              ? (ratio) => {
                  if (ratio > 0 && Number.isFinite(ratio)) {
                    setStageNaturalRatio(ratio);
                  }
                }
              : undefined
          }
          onError={(e) => {
            const fb = getShowcasePreviewFallback(photo.id);
            if (fb && e.currentTarget.src !== fb) {
              e.currentTarget.src = fb;
            }
          }}
        />
      </div>
    );
  };

  return (
    <section
      id={previewMode ? undefined : 'latest-projects'}
      className={previewMode ? 'ps-preview-wrap' : 'section-pad ps-section'}
    >
      <div className={previewMode ? 'ps-preview-inner' : 'container ps-container'}>
        {!previewMode && (
          <div className="ps-section-header">
            <div>
              <span className="section-label">Selected Works</span>
              <h2 className="section-title ps-title">
                Our Latest <em>Project</em>
              </h2>
            </div>

            <div ref={dropdownWrapRef} className="ps-projects-dropdown-wrap">
              <button
                ref={dropdownBtnRef}
                type="button"
                className={`ps-projects-dropdown-btn ${dropdownOpen ? 'is-open' : ''}`}
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                aria-controls="ps-projects-listbox"
                onClick={toggleDropdown}
                onKeyDown={handleDropdownTriggerKeyDown}
              >
                <span>Projects</span>
                <svg
                  className="ps-dropdown-chevron"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M5 7.5L10 12.5L15 7.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <div
                id="ps-projects-listbox"
                role="listbox"
                aria-label="Select featured project"
                aria-hidden={!dropdownOpen}
                className={`ps-projects-popover ${dropdownOpen ? 'is-open' : ''}`}
              >
                <div className="ps-projects-popover-scroll">
                  {visibleDropdownProjects.map((proj, localIdx) => {
                    const idx = pageStart + localIdx;
                    const isActive = proj.id === currentProject.id;
                    return (
                      <button
                        key={proj.id}
                        ref={(el) => {
                          optionRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        tabIndex={dropdownOpen ? 0 : -1}
                        title={`${proj.displayCode}${
                          proj.projectName && proj.projectName !== proj.displayCode
                            ? ` — ${proj.projectName}`
                            : ''
                        }`}
                        className={`ps-dropdown-item ${isActive ? 'is-active' : ''}`}
                        onMouseEnter={() => setFocusedDropdownIdx(idx)}
                        onKeyDown={handleDropdownOptionKeyDown}
                        onClick={() => {
                          selectProjectById(proj.id);
                          dropdownBtnRef.current?.focus();
                        }}
                      >
                        <span className="ps-dropdown-item-left">{proj.displayCode}</span>
                        <span className="ps-dropdown-item-right">
                          {proj.isLatest && <span className="ps-dropdown-latest-badge">Latest</span>}
                          {isActive && (
                            <svg
                              className="ps-dropdown-check"
                              viewBox="0 0 16 16"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {projectCount > PROJECTS_PER_PAGE && (
                  <div className="ps-dropdown-pager">
                    <span className="ps-dropdown-pager-info">
                      {pageStart + 1}–{Math.min(pageEnd, projectCount)} of {projectCount}
                    </span>
                    <div className="ps-dropdown-pager-actions">
                      <button
                        type="button"
                        className="ps-dropdown-page-btn"
                        aria-label="Previous 5 projects"
                        title="Previous 5 projects"
                        tabIndex={dropdownOpen ? 0 : -1}
                        disabled={safeDropdownPage === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDropdownPage((p) => Math.max(0, p - 1));
                        }}
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path
                            d="M4 10L8 6L12 10"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="ps-dropdown-page-btn is-next"
                        aria-label="Next 5 projects"
                        title="Next 5 projects"
                        tabIndex={dropdownOpen ? 0 : -1}
                        disabled={safeDropdownPage >= totalDropdownPages - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDropdownPage((p) => Math.min(totalDropdownPages - 1, p + 1));
                        }}
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path
                            d="M4 6L8 10L12 6"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div key={currentProject.id} className="ps-showcase-card ps-project-reveal">
          <div className="ps-card-head">
            <div className="ps-card-head-left">
              <h3 className="ps-card-title">{projectDisplayName}</h3>
              {(currentProject.projectTitle || currentProject.subtitle) && (
                <span className="ps-card-subtitle">{currentProject.projectTitle || currentProject.subtitle}</span>
              )}
            </div>
            <div className="ps-card-counter" aria-live="polite">
              <span>{String(safePhotoIdx + 1).padStart(2, '0')} / {String(imageCount).padStart(2, '0')}</span>
              {(currentHero?.title || currentHero?.label) && <small>· {currentHero.title || currentHero.label}</small>}
            </div>
          </div>

          <div className="ps-video-grid">
            {/* LEFT COLUMN: Single Main Stage + Thumbs Directly Beneath */}
            <div className="ps-gallery-col">
              <div
                className="ps-hero-stage"
                style={getAdaptiveStageStyle(stageNaturalRatio)}
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  const diff = touchStartX.current - e.changedTouches[0].clientX;
                  if (Math.abs(diff) > 40) {
                    diff > 0 ? handleAdvanceSlide() : handlePrevSlide();
                  }
                }}
              >
                <button
                  type="button"
                  className="ps-stage-trigger"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`View ${currentHero?.label || projectTitle} fullscreen`}
                >
                  {prevPhoto && renderStageSlide(prevPhoto, 'prev')}
                  {currentHero && renderStageSlide(currentHero, 'active')}
                </button>

                {imageCount > 1 && (
                  <>
                    <button
                      type="button"
                      className="ps-stage-arrow ps-stage-arrow--prev"
                      aria-label="Previous photo"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevSlide();
                      }}
                    >
                      <i className="fa fa-chevron-left" />
                    </button>
                    <button
                      type="button"
                      className="ps-stage-arrow ps-stage-arrow--next"
                      aria-label="Next photo"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAdvanceSlide();
                      }}
                    >
                      <i className="fa fa-chevron-right" />
                    </button>
                  </>
                )}
              </div>

              {currentHero?.caption && (
                <p className="ps-stage-caption" aria-live="polite">
                  {currentHero.caption}
                </p>
              )}

              <div className="ps-thumbs-bar">
                <div ref={thumbsViewportRef} className="ps-thumbs-viewport">
                  <div className="ps-thumbs-track">
                    {images.map((item, idx) => (
                      <button
                        key={item.id || `${currentProject.id}-${idx}`}
                        ref={(el) => {
                          thumbButtonRefs.current[idx] = el;
                        }}
                        type="button"
                        className={`ps-thumb-card ${idx === safePhotoIdx ? 'active' : ''}`}
                        onClick={() => goToPhoto(idx)}
                        aria-label={`View ${item.label || `photo ${idx + 1}`} of ${projectTitle}`}
                      >
                        <div className="ps-thumb-media">
                          <AdaptiveProjectImage
                            src={item.image}
                            alt={item.alt || item.label || `${projectDisplayName} view ${idx + 1}`}
                            variant="thumb"
                            decoding="async"
                            onError={(e) => {
                              const fb = getShowcasePreviewFallback(item.id);
                              if (fb && e.currentTarget.src !== fb) {
                                e.currentTarget.src = fb;
                              }
                            }}
                          />
                        </div>
                        {(item.title || item.label) && (
                          <div className="ps-thumb-label">{item.title || item.label}</div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Project Details + Direct Contact CTA */}
            <aside className="ps-details-col">
              <div className="ps-details-panel">
                <h4 className="ps-details-heading">Project Details</h4>

                <dl className="ps-details-list">
                  <div className="ps-detail-row">
                    <dt>Location</dt>
                    <dd>{detailLocation}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Size</dt>
                    <dd>{detailSize}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Project Type</dt>
                    <dd>{detailType}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Category</dt>
                    <dd>{detailCategory}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Scope</dt>
                    <dd>{detailScope}</dd>
                  </div>
                </dl>
                {!previewMode && typeof onOpenProjectDetail === 'function' && (
                  <button
                    type="button"
                    className="ps-view-detail-btn"
                    onClick={() => onOpenProjectDetail(currentProject)}
                  >
                    <span>Explore Full Project Case Study</span>
                    <i className="fa fa-arrow-right" />
                  </button>
                )}
              </div>

              <div className="ps-inspire-card">
                <h4 className="ps-inspire-title">
                  Inspired by the <em>project?</em>
                </h4>
                <p className="ps-inspire-sub">
                  Great Design Begins With a Simple Conversation - Let&apos;s Talk!
                </p>

                <button
                  type="button"
                  className={`ps-inspire-btn ${contactOpen ? 'is-open' : ''}`}
                  aria-expanded={contactOpen}
                  onClick={() => setContactOpen((prev) => !prev)}
                >
                  <span>Contact Us</span>
                  <i className={`fa ${contactOpen ? 'fa-chevron-up' : 'fa-arrow-right'}`} />
                </button>

                {contactOpen && (
                  <div className="ps-contact-direct" role="region" aria-label="Direct contact channels">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ps-direct-link ps-direct-link--wa"
                    >
                      <i className="fab fa-whatsapp" />
                      <span>WhatsApp Us</span>
                    </a>
                    <a
                      href={emailHref}
                      className="ps-direct-link ps-direct-link--mail"
                    >
                      <i className="fa fa-envelope" />
                      <span>Email Us</span>
                    </a>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>

      {lightboxOpen && currentHero && (
        <div
          className="lp-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${projectTitle} Fullscreen View`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="lp-lightbox-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lp-lightbox-close"
              aria-label="Close lightbox"
              onClick={() => setLightboxOpen(false)}
            >
              &times;
            </button>
            <img
              src={currentHero.image}
              alt={`${projectTitle} — ${currentHero.label || detailScope}`}
              className="lp-lightbox-img"
            />
            <div className="lp-lightbox-caption">
              <div>
                <strong>
                  {projectTitle}
                  {currentHero.label ? ` · ${currentHero.label}` : ''}
                </strong>
                <span>
                  {detailType} · {detailSize} · View {safePhotoIdx + 1} of {imageCount}
                </span>
              </div>
              {imageCount > 1 && (
                <div className="lp-lightbox-nav">
                  <button type="button" aria-label="Previous" onClick={handlePrevSlide}>
                    <i className="fa fa-chevron-left" />
                  </button>
                  <button type="button" aria-label="Next" onClick={handleAdvanceSlide}>
                    <i className="fa fa-chevron-right" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
