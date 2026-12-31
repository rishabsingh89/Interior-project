import { useState, useEffect, useMemo, useRef } from 'react';
import { BLOG_CATEGORIES, BLOG_POSTS } from '../data/blogData';
import { parseSmartBlogDescription } from '../utils/blogFormatter';
import AdaptiveProjectImage, { getAdaptiveStageStyle } from './AdaptiveProjectImage';
import '../styles/blogs-reader.css';

function resolveRenderableArticle(post) {
  if (!post) return null;
  if (post.description && String(post.description).trim()) {
    const parsed = parseSmartBlogDescription(post.description, post.excerpt);
    return {
      ...post,
      excerpt: parsed.excerpt || post.excerpt || '',
      lead: parsed.lead || parsed.excerpt || post.excerpt || '',
      sections: parsed.sections.length > 0 ? parsed.sections : post.sections || [],
      highlights: parsed.highlights.length > 0 ? parsed.highlights : post.highlights || [],
      tip: parsed.tip || post.tip || '',
      readTime: parsed.readTime || post.readTime || '3 min read',
    };
  }
  return {
    ...post,
    lead: post.excerpt || '',
    sections: Array.isArray(post.sections) ? post.sections : [],
    highlights: Array.isArray(post.highlights) ? post.highlights : [],
    tip: post.tip || '',
  };
}

export default function BlogsPage({
  categories = [],
  posts = [],
  activeBlogSlug = '',
  onSelectBlogSlug,
  onBackHome,
  onStartProject,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState(null);
  const [activeReaderImgIdx, setActiveReaderImgIdx] = useState(0);
  const [readerImageRatio, setReaderImageRatio] = useState(16 / 9);
  const [copiedSlug, setCopiedSlug] = useState('');
  const readerOverlayRef = useRef(null);

  const availableCategories = useMemo(() => {
    const custom = Array.isArray(categories) && categories.length > 0
      ? categories.filter((cat) => cat && cat !== 'All')
      : BLOG_CATEGORIES.filter((cat) => cat !== 'All');
    return ['All', ...custom];
  }, [categories]);

  const resolvedPosts = useMemo(() => {
    const base = Array.isArray(posts) && posts.length > 0 ? posts : BLOG_POSTS;
    return base
      .filter((p) => p && p.status !== 'draft')
      .map(resolveRenderableArticle);
  }, [posts]);

  useEffect(() => {
    if (!activeBlogSlug) {
      setActiveArticle(null);
      setActiveReaderImgIdx(0);
      return;
    }
    const matched =
      resolvedPosts.find((p) => p.slug === activeBlogSlug || p.id === activeBlogSlug) || null;
    setActiveArticle(matched);
    setActiveReaderImgIdx(0);
  }, [activeBlogSlug, resolvedPosts]);

  useEffect(() => {
    if (!availableCategories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [availableCategories, selectedCategory]);

  const openArticle = (post) => {
    setActiveArticle(post);
    setActiveReaderImgIdx(0);
    setReaderImageRatio(16 / 9);
    setCopiedSlug('');
    onSelectBlogSlug?.(post?.slug || post?.id || '');
  };

  const closeArticle = () => {
    setActiveArticle(null);
    setActiveReaderImgIdx(0);
    setCopiedSlug('');
    onSelectBlogSlug?.('');
  };

  const copyArticleUrl = async (slug) => {
    if (!slug) return;
    const url = `https://www.efivestudio.in/blogs/${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(''), 2200);
    } catch {
      // ignore clipboard denial
    }
  };

  useEffect(() => {
    if (!activeArticle) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeArticle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeArticle]);

  useEffect(() => {
    if (activeArticle && readerOverlayRef.current) {
      readerOverlayRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeArticle?.id, activeArticle?.slug]);

  const filteredPosts = useMemo(() => {
    if (selectedCategory === 'All') return resolvedPosts;
    return resolvedPosts.filter((post) => post.category === selectedCategory);
  }, [selectedCategory, resolvedPosts]);

  const activeArticleIndex = useMemo(() => {
    if (!activeArticle) return -1;
    return resolvedPosts.findIndex(
      (p) =>
        (activeArticle.slug && p.slug === activeArticle.slug) ||
        p.id === activeArticle.id
    );
  }, [activeArticle, resolvedPosts]);

  const prevArticle =
    activeArticleIndex > 0 ? resolvedPosts[activeArticleIndex - 1] : null;
  const nextArticle =
    activeArticleIndex >= 0 && activeArticleIndex < resolvedPosts.length - 1
      ? resolvedPosts[activeArticleIndex + 1]
      : null;

  return (
    <div className="blogs-page">
      <div className="blogs-page-bg" aria-hidden="true" />
      {/* ─── TOP HEADER & CATEGORY FILTER BAR ─── */}
      <section className="blogs-hero-section">
        <div className="container about-page-hero-inner">
          <div className="calc-top-bar">
            <button type="button" className="calc-back-btn blogs-back-btn" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Efive Studio
            </button>
          </div>

          <div className="blogs-hero-card">
            <div className="blogs-hero-copy">
              <span className="about-page-eyebrow">Journal · EFive Studio</span>
              <h1 className="blogs-page-title">
                Architecture, Interiors &amp; <em>Vastu Insights</em>
              </h1>
              <p className="blogs-page-subtitle">
                Practical guides on villa planning, custom interior detailing, 81-Pada Vastu alignment, and construction cost control from our studio desk.
              </p>
            </div>

            <div className="blogs-filter-row" role="tablist" aria-label="Filter blog articles by category">
              {availableCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === category}
                  className={`blogs-filter-pill ${selectedCategory === category ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── ARTICLES GRID ─── */}
      <section className="blogs-grid-section">
        <div className="container">
          <div className="blogs-grid">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="blog-card"
                onClick={() => openArticle(post)}
              >
                <div className="blog-card-media">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="blog-category-badge">{post.category}</span>
                </div>

                <div className="blog-card-body">
                  <div className="blog-meta-row">
                    <span><i className="fa fa-calendar" aria-hidden="true" /> {post.date}</span>
                    <span><i className="fa fa-clock" aria-hidden="true" /> {post.readTime}</span>
                  </div>

                  <h2 className="blog-card-title">{post.title}</h2>
                  <p className="blog-card-excerpt">{post.excerpt}</p>

                  <div className="blog-card-footer">
                    <div className="blog-author-meta">
                      <strong>{post.author}</strong>
                      <span>{post.authorRole}</span>
                    </div>
                    <a
                      href={`/blogs/${encodeURIComponent(post.slug || post.id)}`}
                      className="blog-read-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openArticle(post);
                      }}
                    >
                      Read Article <i className="fa fa-arrow-right" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="about-cta-banner blogs-cta-banner">
            <div>
              <span className="about-page-eyebrow">Studio Consultation</span>
              <h3>Planning a Residence, Interior, or Vastu Audit?</h3>
              <p>Share your plot dimensions or floor plan to receive tailored design guidance from our architects.</p>
            </div>
            <button type="button" className="btn btn-gold" onClick={onStartProject}>
              Start a Project <i className="fa fa-arrow-right" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── FULL-SCREEN ARTICLE READER ─── */}
      {activeArticle && (
        <div
          ref={readerOverlayRef}
          className="blog-fullscreen-overlay blog-reader-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blogModalTitle"
        >
          <header className="blog-fullscreen-header">
            <div className="blog-fullscreen-header-inner">
              <div className="blog-fullscreen-header-left">
                <button
                  type="button"
                  className="blog-fullscreen-back-btn"
                  onClick={closeArticle}
                >
                  <i className="fa fa-arrow-left" aria-hidden="true" /> All Blogs
                </button>
                <span className="blog-fullscreen-meta-pill">
                  {activeArticle.category} · {activeArticle.readTime}
                </span>
              </div>

              <div className="blog-fullscreen-header-actions">
                <button
                  type="button"
                  className="blog-copy-link-btn"
                  onClick={() => void copyArticleUrl(activeArticle.slug || activeArticle.id)}
                >
                  <i className={`fa ${copiedSlug === (activeArticle.slug || activeArticle.id) ? 'fa-check' : 'fa-link'}`} />{' '}
                  {copiedSlug === (activeArticle.slug || activeArticle.id) ? 'Link Copied' : 'Copy Link'}
                </button>
                <button
                  type="button"
                  className="blog-fullscreen-close-btn"
                  aria-label="Close article"
                  onClick={closeArticle}
                >
                  &times;
                </button>
              </div>
            </div>
          </header>

          <article className="blog-fullscreen-container">
            <h1 id="blogModalTitle" className="blog-fullscreen-title">
              {activeArticle.title}
            </h1>
            <p className="blog-fullscreen-byline">
              By <strong>{activeArticle.author}</strong> ({activeArticle.authorRole}) · {activeArticle.date}
            </p>

            {(() => {
              const galleryImgs =
                Array.isArray(activeArticle.images) && activeArticle.images.length > 0
                  ? activeArticle.images
                  : [{ id: 'cover', image: activeArticle.coverImage, alt: activeArticle.imageAlt || activeArticle.title }];
              const activeIdx = activeReaderImgIdx % galleryImgs.length;
              const currentImg = galleryImgs[activeIdx] || galleryImgs[0];
              const figureStageStyle = getAdaptiveStageStyle(readerImageRatio);
              return (
                <div className="blog-fullscreen-media">
                  <div className="blog-fullscreen-figure" style={figureStageStyle}>
                    <AdaptiveProjectImage
                      className="blog-fullscreen-cover"
                      src={currentImg.image}
                      alt={currentImg.alt || activeArticle.imageAlt || activeArticle.title}
                      onNaturalAspect={setReaderImageRatio}
                    />
                    {galleryImgs.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="blog-fullscreen-nav-arrow prev"
                          aria-label="Previous blog image"
                          onClick={() =>
                            setActiveReaderImgIdx((prev) => (prev - 1 + galleryImgs.length) % galleryImgs.length)
                          }
                        >
                          <i className="fa fa-chevron-left" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="blog-fullscreen-nav-arrow next"
                          aria-label="Next blog image"
                          onClick={() =>
                            setActiveReaderImgIdx((prev) => (prev + 1) % galleryImgs.length)
                          }
                        >
                          <i className="fa fa-chevron-right" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                  {currentImg.caption && (
                    <p className="blog-fullscreen-caption">{currentImg.caption}</p>
                  )}
                  {galleryImgs.length > 1 && (
                    <div className="blog-fullscreen-thumbs">
                      {galleryImgs.map((gImg, gIdx) => (
                        <button
                          key={gImg.id || gIdx}
                          type="button"
                          className={`blog-fullscreen-thumb ${gIdx === activeIdx ? 'active' : ''}`}
                          onClick={() => setActiveReaderImgIdx(gIdx)}
                          aria-label={`View blog image ${gIdx + 1}`}
                        >
                          <img
                            src={gImg.image}
                            alt={gImg.alt || gImg.title || `Blog gallery ${gIdx + 1}`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="blog-fullscreen-body">
              <p className="blog-fullscreen-lead">{activeArticle.lead || activeArticle.excerpt}</p>

              {activeArticle.sections.map((section, idx) => (
                <div key={`${section.heading}-${idx}`} className="blog-reader-section">
                  {section.heading && <h4>{section.heading}</h4>}
                  {String(section.body || '')
                    .split('\n\n')
                    .filter(Boolean)
                    .map((paragraph, pIdx) => (
                      <p key={pIdx} className={pIdx > 0 ? 'blog-reader-subpara' : ''}>
                        {paragraph}
                      </p>
                    ))}
                </div>
              ))}

              {activeArticle.tip && (
                <div className="blog-reader-tip">
                  <strong>
                    <i className="fa fa-lightbulb" /> Studio Tip
                  </strong>
                  <p>{activeArticle.tip}</p>
                </div>
              )}

              {activeArticle.highlights?.length > 0 && (
                <div className="blog-reader-takeaways">
                  <strong>Key Studio Takeaways</strong>
                  <ul className="modal-list">
                    {activeArticle.highlights.map((pt) => (
                      <li key={pt}>
                        <i className="fa fa-check" /> {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(prevArticle || nextArticle) && (
                <nav className="blog-fullscreen-article-nav" aria-label="Read adjacent blog articles">
                  {prevArticle ? (
                    <button
                      type="button"
                      className="blog-fullscreen-step-btn prev"
                      onClick={() => openArticle(prevArticle)}
                    >
                      <span className="blog-fullscreen-step-label">
                        <i className="fa fa-arrow-left" aria-hidden="true" /> Previous Blog
                      </span>
                      <span className="blog-fullscreen-step-title">{prevArticle.title}</span>
                    </button>
                  ) : (
                    <div />
                  )}
                  {nextArticle && (
                    <button
                      type="button"
                      className="blog-fullscreen-step-btn next"
                      onClick={() => openArticle(nextArticle)}
                    >
                      <span className="blog-fullscreen-step-label">
                        Next Blog <i className="fa fa-arrow-right" aria-hidden="true" />
                      </span>
                      <span className="blog-fullscreen-step-title">{nextArticle.title}</span>
                    </button>
                  )}
                </nav>
              )}

              <button
                type="button"
                className="btn btn-dark btn-full"
                onClick={() => {
                  closeArticle();
                  onStartProject();
                }}
              >
                Discuss Your Project With EFive Studio <i className="fa fa-arrow-right" />
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
