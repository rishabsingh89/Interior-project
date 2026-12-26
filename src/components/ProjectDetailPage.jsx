import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  getDistinctProjectName,
  getDynamicPublishedProjects,
  getShowcasePreviewFallback,
} from '../data/showcaseProjectsStore';
import AdaptiveProjectImage from './AdaptiveProjectImage';

const WHATSAPP_NUMBER = '918690020072';
const STUDIO_EMAIL = 'abhimanyu@efivestudio.in';

export default function ProjectDetailPage({
  projects = [],
  slug = '',
  previewProject = null,
  onSelectProject,
  onBackHome,
  onStartProject,
}) {
  const publishedList = useMemo(() => getDynamicPublishedProjects(projects), [projects]);

  const project = useMemo(() => {
    if (previewProject) return previewProject;
    const target = String(slug || '').trim().toLowerCase();
    return (
      publishedList.find(
        (p) => String(p.slug || '').toLowerCase() === target || String(p.id || '').toLowerCase() === target
      ) || null
    );
  }, [previewProject, publishedList, slug]);

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [stageAspectRatio, setStageAspectRatio] = useState('4 / 3');

  useEffect(() => {
    setActivePhotoIdx(0);
    setLightboxOpen(false);
    setStageAspectRatio('4 / 3');
  }, [project?.id, project?.slug]);

  const images = project?.images || [];
  const imageCount = images.length;
  const safeIdx = imageCount > 0 ? activePhotoIdx % imageCount : 0;
  const activePhoto = imageCount > 0 ? images[safeIdx] : null;

  const handleNext = useCallback(() => {
    if (imageCount <= 1) return;
    setActivePhotoIdx((i) => (i + 1) % imageCount);
  }, [imageCount]);

  const handlePrev = useCallback(() => {
    if (imageCount <= 1) return;
    setActivePhotoIdx((i) => (i - 1 + imageCount) % imageCount);
  }, [imageCount]);

  useEffect(() => {
    if (!lightboxOpen || imageCount === 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxOpen, imageCount, handleNext, handlePrev]);

  if (!project) {
    return (
      <div className="project-detail-page">
        <section className="admin-hero">
          <div className="admin-hero-bg" />
          <div className="container admin-hero-inner">
            <button type="button" className="calc-back-btn" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Latest Projects
            </button>
            <div className="admin-hero-copy">
              <span className="section-label light">Portfolio Archive</span>
              <h1 className="calc-hero-title">
                Project <em>Not Found</em>
              </h1>
              <p className="calc-hero-sub">
                This project link may be unpublished or removed. Browse all active studio works below.
              </p>
              <button
                type="button"
                className="btn btn-gold"
                style={{ marginTop: '1.2rem' }}
                onClick={onBackHome}
              >
                Explore Published Projects <i className="fa fa-arrow-right" />
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const displayCode = project.displayCode || project.projectNumber || project.code || 'Project 00';
  const displayName = getDistinctProjectName(project);
  const displaySubtitle = project.projectTitle || project.subtitle || 'Architecture & Interior Design';
  const displayDesc =
    project.description ||
    `${displayCode}${displayName ? ` — ${displayName}` : ''} is an architectural & interior commission crafted by Efive Studio in ${
      project.location || 'Delhi NCR'
    } featuring spatial planning, bespoke millwork, and end-to-end execution.`;

  const whatsappText = [
    `Hello Efive Studio, I viewed "${displayCode}${displayName ? ` — ${displayName}` : ''}" on your website.`,
    `• Location: ${project.location || 'Delhi NCR'}`,
    `• Size: ${project.size || 'On Request'}`,
    `• Type: ${project.projectType || 'Architecture & Interior'}`,
    `• Scope: ${project.scope || displaySubtitle}`,
    'Please share more project details and consultation availability.',
  ].join('\n');

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`;
  const emailHref = `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(
    `Enquiry — ${displayCode}${displayName ? `: ${displayName}` : ''}`
  )}&body=${encodeURIComponent(whatsappText)}`;

  const handleFallback = (imgId) => (e) => {
    const fb = getShowcasePreviewFallback(imgId);
    if (fb && e.currentTarget.src !== fb) {
      e.currentTarget.src = fb;
    }
  };

  return (
    <div className={previewProject ? 'project-detail-page is-preview' : 'project-detail-page'}>
      <section className="admin-hero project-detail-hero">
        <div className="admin-hero-bg" />
        <div className="container admin-hero-inner">
          {!previewProject && (
            <div className="calc-top-bar">
              <button type="button" className="calc-back-btn" onClick={onBackHome}>
                <i className="fa fa-arrow-left" /> All Latest Projects
              </button>
              <span className="project-detail-slug-badge">
                /projects/{project.slug}
              </span>
            </div>
          )}

          <div className="project-detail-hero-grid">
            <div className="admin-hero-copy">
              <span className="section-label light">
                {displayCode} · {project.category || 'Architecture & Interiors'}
              </span>
              <h1 className="calc-hero-title">
                {displayName ? (
                  <>
                    {displayCode}: <em>{displayName}</em>
                  </>
                ) : (
                  <>
                    {displayCode} · <em>{displaySubtitle}</em>
                  </>
                )}
              </h1>
              {displayName && <p className="project-detail-subtitle">{displaySubtitle}</p>}
              <p className="calc-hero-sub project-detail-desc">{displayDesc}</p>

              <div className="project-detail-quick-stats">
                {project.location && (
                  <span>
                    <i className="fa fa-map-marker-alt" /> {project.location}
                  </span>
                )}
                {project.size && (
                  <span>
                    <i className="fa fa-ruler-combined" /> {project.size}
                  </span>
                )}
                {project.projectType && (
                  <span>
                    <i className="fa fa-building" /> {project.projectType}
                  </span>
                )}
                <span>
                  <i className="fa fa-images" /> {imageCount} Gallery {imageCount === 1 ? 'View' : 'Views'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad project-detail-body">
        <div className="container ps-container">
          <div className="ps-video-grid project-detail-grid">
            <div className="ps-gallery-col">
              {activePhoto && (
                <div
                  className="ps-hero-stage project-detail-stage"
                  style={{ aspectRatio: stageAspectRatio }}
                >
                  <button
                    type="button"
                    className="ps-stage-trigger"
                    onClick={() => !previewProject && setLightboxOpen(true)}
                    aria-label={`Inspect ${activePhoto.title || activePhoto.label || displayCode}`}
                  >
                    <AdaptiveProjectImage
                      src={activePhoto.image}
                      alt={
                        activePhoto.alt ||
                        project.imageAlt ||
                        `${displayCode} — ${activePhoto.title || activePhoto.label || displaySubtitle}`
                      }
                      className="ps-frame-img"
                      variant="stage"
                      onNaturalAspect={(ratio) => {
                        if (ratio >= 1.2 && ratio <= 2.15) {
                          setStageAspectRatio(String(Number(ratio.toFixed(4))));
                        } else {
                          setStageAspectRatio('4 / 3');
                        }
                      }}
                      onError={handleFallback(activePhoto.id)}
                    />
                  </button>

                  {imageCount > 1 && (
                    <>
                      <button
                        type="button"
                        className="ps-stage-arrow ps-stage-arrow--prev"
                        aria-label="Previous image"
                        onClick={handlePrev}
                      >
                        <i className="fa fa-chevron-left" />
                      </button>
                      <button
                        type="button"
                        className="ps-stage-arrow ps-stage-arrow--next"
                        aria-label="Next image"
                        onClick={handleNext}
                      >
                        <i className="fa fa-chevron-right" />
                      </button>
                    </>
                  )}
                </div>
              )}

              {activePhoto && (activePhoto.title || activePhoto.label || activePhoto.caption) && (
                <div className="project-detail-active-caption">
                  <div>
                    <strong>{activePhoto.title || activePhoto.label}</strong>
                    {activePhoto.caption && <p>{activePhoto.caption}</p>}
                  </div>
                  <span>
                    {String(safeIdx + 1).padStart(2, '0')} / {String(imageCount).padStart(2, '0')}
                  </span>
                </div>
              )}

              <div className="project-detail-thumbs-grid">
                {images.map((item, idx) => (
                  <button
                    key={item.id || idx}
                    type="button"
                    className={`ps-thumb-card ${idx === safeIdx ? 'active' : ''}`}
                    onClick={() => setActivePhotoIdx(idx)}
                  >
                    <div className="ps-thumb-media">
                      <AdaptiveProjectImage
                        src={item.image}
                        alt={item.alt || `${displayCode} view ${idx + 1}`}
                        variant="thumb"
                        onError={handleFallback(item.id)}
                      />
                    </div>
                    {(item.title || item.label) && (
                      <div className="ps-thumb-label">{item.title || item.label}</div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <aside className="ps-details-col">
              <div className="ps-details-panel">
                <h4 className="ps-details-heading">Project Specifications</h4>
                <dl className="ps-details-list">
                  <div className="ps-detail-row">
                    <dt>Project No.</dt>
                    <dd>{displayCode}</dd>
                  </div>
                  {displayName && (
                    <div className="ps-detail-row">
                      <dt>Project Name</dt>
                      <dd>{displayName}</dd>
                    </div>
                  )}
                  <div className="ps-detail-row">
                    <dt>Location</dt>
                    <dd>{project.location || 'Delhi NCR'}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Size</dt>
                    <dd>{project.size || 'On Request'}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Project Type</dt>
                    <dd>{project.projectType || 'Architecture & Interior'}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Category</dt>
                    <dd>{project.category || 'Residential'}</dd>
                  </div>
                  <div className="ps-detail-row">
                    <dt>Scope</dt>
                    <dd>{project.scope || displaySubtitle}</dd>
                  </div>
                </dl>
              </div>

              <div className="ps-inspire-card">
                <h4 className="ps-inspire-title">
                  Plan a Similar <em>Commission?</em>
                </h4>
                <p className="ps-inspire-sub">
                  Speak directly with Efive Studio architects for feasibility, GFC drawings, and turnkey execution.
                </p>

                {!previewProject && typeof onStartProject === 'function' && (
                  <button
                    type="button"
                    className="btn btn-gold btn-full"
                    style={{ marginBottom: '0.65rem' }}
                    onClick={() => onStartProject(project)}
                  >
                    Request Consultation <i className="fa fa-arrow-right" />
                  </button>
                )}

                <div className="ps-contact-direct" role="region" aria-label="Direct contact links">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ps-direct-link ps-direct-link--wa"
                  >
                    <i className="fab fa-whatsapp" />
                    <span>WhatsApp</span>
                  </a>
                  <a href={emailHref} className="ps-direct-link ps-direct-link--mail">
                    <i className="fa fa-envelope" />
                    <span>Email Us</span>
                  </a>
                </div>
              </div>
            </aside>
          </div>

          {!previewProject && publishedList.length > 1 && (
            <div className="project-detail-more">
              <div className="project-detail-more-head">
                <h3>
                  Explore All Published Portfolios <span>({publishedList.length})</span>
                </h3>
              </div>
              <div className="project-detail-more-grid">
                {publishedList.map((item) => {
                  const isCurrent = item.id === project.id || item.slug === project.slug;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`project-detail-more-card ${isCurrent ? 'is-current' : ''}`}
                      onClick={() => onSelectProject?.(item)}
                    >
                      <div className="project-detail-more-media">
                        <AdaptiveProjectImage
                          src={item.coverImage || item.images?.[0]?.image}
                          alt={item.imageAlt || item.projectName || item.code}
                          variant="thumb"
                          onError={handleFallback(item.coverImageId || item.images?.[0]?.id)}
                        />
                      </div>
                      <div className="project-detail-more-meta">
                        <strong>{item.projectNumber || item.code}</strong>
                        <span>{item.projectName && item.projectName !== item.code ? item.projectName : item.subtitle}</span>
                        <small>{item.location || item.category}</small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {!previewProject && lightboxOpen && activePhoto && (
        <div
          className="lp-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${displayCode} Fullscreen View`}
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
              src={activePhoto.image}
              alt={activePhoto.alt || `${displayCode} view`}
              className="lp-lightbox-img"
              onError={handleFallback(activePhoto.id)}
            />
            <div className="lp-lightbox-caption">
              <div>
                <strong>
                  {displayCode}
                  {activePhoto.title || activePhoto.label ? ` · ${activePhoto.title || activePhoto.label}` : ''}
                </strong>
                <span>
                  {activePhoto.caption || `${project.projectType || 'Project'} · ${project.location || 'India'}`} · View{' '}
                  {safeIdx + 1} of {imageCount}
                </span>
              </div>
              {imageCount > 1 && (
                <div className="lp-lightbox-nav">
                  <button type="button" aria-label="Previous" onClick={handlePrev}>
                    <i className="fa fa-chevron-left" />
                  </button>
                  <button type="button" aria-label="Next" onClick={handleNext}>
                    <i className="fa fa-chevron-right" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
