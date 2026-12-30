import { useState, useEffect, useMemo } from 'react';
import { BLOG_CATEGORIES, BLOG_POSTS } from '../data/blogData';
import { parseSmartBlogDescription } from '../utils/blogFormatter';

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
  const [copiedSlug, setCopiedSlug] = useState('');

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

  const filteredPosts = useMemo(() => {
    if (selectedCategory === 'All') return resolvedPosts;
    return resolvedPosts.filter((post) => post.category === selectedCategory);
  }, [selectedCategory, resolvedPosts]);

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
              <article key={post.id} className="blog-card">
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

      {/* ─── ARTICLE READER MODAL ─── */}
      {activeArticle && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blogModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeArticle();
          }}
        >
          <div className="modal-card blog-reader-modal">
            <button
              type="button"
              className="modal-close"
              aria-label="Close article"
              onClick={closeArticle}
            >
              &times;
            </button>

            <div className="blog-reader-topbar">
              <span className="modal-eyebrow">
                {activeArticle.category} · {activeArticle.readTime}
              </span>
              <button
                type="button"
                className="blog-copy-link-btn"
                onClick={() => void copyArticleUrl(activeArticle.slug || activeArticle.id)}
              >
                <i className={`fa ${copiedSlug === (activeArticle.slug || activeArticle.id) ? 'fa-check' : 'fa-link'}`} />{' '}
                {copiedSlug === (activeArticle.slug || activeArticle.id) ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
            <h3 id="blogModalTitle" className="modal-title">
              {activeArticle.title}
            </h3>
            <p className="blog-reader-byline">
              By <strong>{activeArticle.author}</strong> ({activeArticle.authorRole}) · {activeArticle.date}
            </p>

            {(() => {
              const galleryImgs =
                Array.isArray(activeArticle.images) && activeArticle.images.length > 0
                  ? activeArticle.images
                  : [{ id: 'cover', image: activeArticle.coverImage, alt: activeArticle.imageAlt || activeArticle.title }];
              const currentImg = galleryImgs[activeReaderImgIdx % galleryImgs.length] || galleryImgs[0];
              return (
                <>
                  <img
                    className="modal-img blog-reader-cover"
                    src={currentImg.image}
                    alt={currentImg.alt || activeArticle.imageAlt || activeArticle.title}
                  />
                  {currentImg.caption && (
                    <p style={{ fontSize: '0.84rem', color: '#6b655c', marginTop: '-0.55rem', marginBottom: '0.9rem' }}>
                      {currentImg.caption}
                    </p>
                  )}
                  {galleryImgs.length > 1 && (
                    <div
                      style={{
                        display: 'flex',
                        gap: '0.6rem',
                        overflowX: 'auto',
                        paddingBottom: '0.45rem',
                        marginBottom: '1rem',
                      }}
                    >
                      {galleryImgs.map((gImg, gIdx) => (
                        <button
                          key={gImg.id || gIdx}
                          type="button"
                          onClick={() => setActiveReaderImgIdx(gIdx)}
                          style={{
                            border: gIdx === activeReaderImgIdx ? '2px solid #c8a96e' : '1px solid rgba(0,0,0,0.12)',
                            borderRadius: '8px',
                            padding: 0,
                            overflow: 'hidden',
                            width: '84px',
                            height: '58px',
                            flexShrink: 0,
                            cursor: 'pointer',
                            background: '#111',
                          }}
                          aria-label={`View blog image ${gIdx + 1}`}
                        >
                          <img
                            src={gImg.image}
                            alt={gImg.alt || gImg.title || `Blog gallery ${gIdx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}

            <p className="blog-reader-lead">{activeArticle.lead || activeArticle.excerpt}</p>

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
        </div>
      )}
    </div>
  );
}
