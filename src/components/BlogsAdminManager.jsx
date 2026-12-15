import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  getStoredAdminPassword,
  readImageFileExact,
} from '../data/latestProjectsStore';
import { DEFAULT_BLOG_CATEGORIES, DEFAULT_BLOG_POSTS } from '../data/blogsStore';
import { extractImagesFromClipboardData } from '../data/showcaseProjectsStore';
import {
  autoBeautifyPersonalText,
  blogPostToRawDescription,
  parseSmartBlogDescription,
} from '../utils/blogFormatter';

async function compressBlogCoverPhoto(file) {
  if (!file || !String(file.type || '').startsWith('image/') || file.size <= 220 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxW = 1400;
    const maxH = 960;
    const ratio = Math.min(maxW / bitmap.width, maxH / bitmap.height, 1);
    const targetW = Math.max(1, Math.round(bitmap.width * ratio));
    const targetH = Math.max(1, Math.round(bitmap.height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close?.();

    const webpBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (webpBlob && webpBlob.size > 0 && webpBlob.size < file.size) {
      const baseName = String(file.name || 'blog-cover').replace(/\.[^.]+$/, '');
      return new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' });
    }
  } catch {
    // Fall back cleanly to original file
  }
  return file;
}

function getCurrentMonthYearLabel() {
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date());
  } catch {
    return 'December 2026';
  }
}

function hydrateEditablePost(post, fallbackCategory) {
  const description = blogPostToRawDescription(post, { includeExcerpt: false });
  return {
    ...post,
    category: post?.category || fallbackCategory || 'Architecture',
    excerpt: String(post?.excerpt || '').trim(),
    description,
    coverImage: post?.coverImage || '/hero/hero-1-wide.webp',
    author: post?.author || 'Abhimanyu Kumar',
    authorRole: post?.authorRole || 'Founder & Architect',
    date: post?.date || getCurrentMonthYearLabel(),
  };
}

function buildPublishPayload(categoriesList, postsList) {
  const preparedPosts = postsList.map((post) => {
    const cleanExcerpt = String(post.excerpt || '').trim();
    const parsed = parseSmartBlogDescription(post.description || '', cleanExcerpt);
    return {
      ...post,
      title: String(post.title || '').trim() || 'EFive Studio Journal',
      excerpt: cleanExcerpt || parsed.excerpt || '',
      sections: parsed.sections.length > 0 ? parsed.sections : post.sections || [],
      highlights: parsed.highlights.length > 0 ? parsed.highlights : post.highlights || [],
      tip: parsed.tip || '',
      readTime: parsed.readTime || post.readTime || '3 min read',
    };
  });

  return {
    categories: categoriesList,
    posts: preparedPosts,
  };
}

export default function BlogsAdminManager({
  blogState,
  passwordFallback = '',
  onSaveBlogs,
  onViewBlogsPage,
  onAuthError,
}) {
  const initialCategories =
    Array.isArray(blogState?.categories) && blogState.categories.length > 0
      ? blogState.categories
      : DEFAULT_BLOG_CATEGORIES;
  const initialPosts =
    Array.isArray(blogState?.posts) && blogState.posts.length > 0
      ? blogState.posts
      : DEFAULT_BLOG_POSTS;

  const [categories, setCategories] = useState(initialCategories);
  const [posts, setPosts] = useState(() =>
    initialPosts.map((p) => hydrateEditablePost(p, initialCategories[0]))
  );
  const [openedPostId, setOpenedPostId] = useState(null);
  const [filterSection, setFilterSection] = useState('All');
  const [newSectionInput, setNewSectionInput] = useState('');
  const [previewMode, setPreviewMode] = useState('split'); // 'split' | 'preview'
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');
  const [dirty, setDirty] = useState(false);

  const rawImageFilesRef = useRef({});
  const fileInputRef = useRef(null);
  const descriptionRef = useRef(null);

  const postsRef = useRef(posts);
  postsRef.current = posts;
  const categoriesRef = useRef(categories);
  categoriesRef.current = categories;
  const editSeqRef = useRef(0);
  const isSavingRef = useRef(false);
  const pendingSaveReasonRef = useRef(null);
  const autoSaveTimerRef = useRef(null);

  useEffect(() => {
    if (dirty || editSeqRef.current > 0) return;
    const nextCats =
      Array.isArray(blogState?.categories) && blogState.categories.length > 0
        ? blogState.categories
        : DEFAULT_BLOG_CATEGORIES;
    const nextPosts =
      Array.isArray(blogState?.posts) && blogState.posts.length > 0
        ? blogState.posts
        : DEFAULT_BLOG_POSTS;
    setCategories(nextCats);
    setPosts(nextPosts.map((p) => hydrateEditablePost(p, nextCats[0])));
  }, [blogState, dirty]);

  const activePost = useMemo(() => {
    if (!openedPostId) return null;
    return posts.find((p) => p.id === openedPostId) || null;
  }, [posts, openedPostId]);

  const filteredPosts = useMemo(() => {
    if (filterSection === 'All') return posts;
    return posts.filter((p) => p.category === filterSection);
  }, [posts, filterSection]);

  const parsedPreview = useMemo(() => {
    if (!activePost) return null;
    return parseSmartBlogDescription(activePost.description, activePost.excerpt);
  }, [activePost]);

  const persistNow = useCallback(
    async (reason = 'manual') => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }

      if (isSavingRef.current) {
        pendingSaveReasonRef.current = reason;
        return null;
      }

      const targetSeq = editSeqRef.current;
      const activePassword = getStoredAdminPassword() || passwordFallback;
      const payload = buildPublishPayload(categoriesRef.current, postsRef.current);
      const filesSnapshot = { ...rawImageFilesRef.current };

      isSavingRef.current = true;
      setIsSaving(true);
      setStatusError('');
      if (reason === 'image') {
        setStatusMessage('Uploading new blog photo & publishing live...');
      } else if (reason === 'auto') {
        setStatusMessage('Auto-saving blog changes live...');
      } else {
        setStatusMessage('Publishing blog updates live across website...');
      }

      try {
        const saved = await onSaveBlogs(
          {
            ...payload,
            imageFilesMap: filesSnapshot,
          },
          activePassword
        );

        Object.keys(filesSnapshot).forEach((k) => {
          if (rawImageFilesRef.current[k] === filesSnapshot[k]) {
            delete rawImageFilesRef.current[k];
          }
        });

        if (saved?.posts) {
          const urlMap = new Map(saved.posts.map((p) => [p.id, p.coverImage]));
          if (editSeqRef.current === targetSeq) {
            setCategories(saved.categories || categoriesRef.current);
            setPosts(
              saved.posts.map((p) =>
                hydrateEditablePost(p, (saved.categories || categoriesRef.current)[0])
              )
            );
            setDirty(false);
          } else {
            // Preserve newer concurrent keystrokes while applying uploaded cloud image URLs
            setPosts((prev) =>
              prev.map((item) => {
                const uploadedUrl = urlMap.get(item.id);
                if (uploadedUrl && String(item.coverImage || '').startsWith('data:')) {
                  return { ...item, coverImage: uploadedUrl };
                }
                return item;
              })
            );
          }
        } else if (editSeqRef.current === targetSeq) {
          setDirty(false);
        }

        if (saved?.savedLocalOnly) {
          setStatusMessage('Saved in local preview (connect Vercel Blob token for multi-device sync).');
        } else if (saved?.githubSynced) {
          setStatusMessage(
            reason === 'image'
              ? 'New blog image uploaded, pushed to GitHub & LIVE on website!'
              : 'Blog edits published LIVE & synced to GitHub!'
          );
        } else {
          setStatusMessage(
            reason === 'image'
              ? 'New blog image uploaded & LIVE on website now!'
              : 'All blog edits are LIVE on website now!'
          );
        }
        return saved;
      } catch (err) {
        if (err?.message === 'ADMIN_UNAUTHORIZED') {
          onAuthError?.();
        } else {
          setStatusError(err?.message || 'Could not publish blog updates. Please try again.');
          setStatusMessage('');
        }
        return null;
      } finally {
        isSavingRef.current = false;
        setIsSaving(false);
        const queuedReason = pendingSaveReasonRef.current;
        pendingSaveReasonRef.current = null;
        if (queuedReason) {
          void persistNow(queuedReason);
        }
      }
    },
    [onSaveBlogs, onAuthError, passwordFallback]
  );

  const scheduleAutoSave = useCallback(
    (delayMs = 1500, reason = 'auto') => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        autoSaveTimerRef.current = null;
        void persistNow(reason);
      }, delayMs);
    },
    [persistNow]
  );

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const closeEditorModal = useCallback(() => {
    setOpenedPostId(null);
    if (dirty) {
      void persistNow('auto');
    }
  }, [dirty, persistNow]);

  useEffect(() => {
    if (!openedPostId) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeEditorModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openedPostId, closeEditorModal]);

  const updateActiveField = (field, value) => {
    if (!activePost) return;
    editSeqRef.current += 1;
    setDirty(true);
    setStatusError('');
    setPosts((prev) => {
      const next = prev.map((item) => {
        if (item.id !== activePost.id) return item;
        const updated = { ...item, [field]: value };
        if (field === 'description' || field === 'excerpt') {
          const explicitExcerpt = field === 'excerpt' ? value : item.excerpt;
          const descText = field === 'description' ? value : item.description;
          const formatted = parseSmartBlogDescription(descText, explicitExcerpt);
          updated.excerpt = String(explicitExcerpt || '').trim() || formatted.excerpt;
          updated.sections = formatted.sections;
          updated.highlights = formatted.highlights;
          updated.tip = formatted.tip;
          updated.readTime = formatted.readTime;
        }
        return updated;
      });
      postsRef.current = next;
      return next;
    });
    scheduleAutoSave(1500, 'auto');
  };

  const handleOpenBlog = (postId) => {
    setOpenedPostId(postId);
    setPreviewMode('split');
    setStatusError('');
  };

  const handleCreateBlog = () => {
    const defaultCat = filterSection !== 'All' ? filterSection : categories[0] || 'Architecture';
    const newId = `blog-${Date.now()}`;
    const starterExcerpt =
      'Write a crisp 1–2 line summary here that appears right below your blog cover image.';
    const starterBody =
      '## Key Architectural Approach\n' +
      'Share your practical design perspective, material choices, and planning insights here.\n\n' +
      'Pro Tip: Add a practical note for homeowners or clients.\n\n' +
      'Key Takeaways:\n' +
      '- Point 1: Highlight an important planning detail.\n' +
      '- Point 2: Mention material, spatial, or Vastu harmony.';

    const parsed = parseSmartBlogDescription(starterBody, starterExcerpt);
    const newBlog = {
      id: newId,
      category: defaultCat,
      title: 'Untitled Studio Insight',
      excerpt: starterExcerpt,
      description: starterBody,
      sections: parsed.sections,
      highlights: parsed.highlights,
      tip: parsed.tip,
      coverImage: '/hero/hero-1-wide.webp',
      author: 'Abhimanyu Kumar',
      authorRole: 'Founder & Architect',
      date: getCurrentMonthYearLabel(),
      readTime: parsed.readTime,
    };

    editSeqRef.current += 1;
    setDirty(true);
    setPosts((prev) => {
      const next = [newBlog, ...prev];
      postsRef.current = next;
      return next;
    });
    setOpenedPostId(newId);
    setFilterSection('All');
    setStatusError('');
    setStatusMessage('New blog opened! Click the image above to pick a photo from your files — it publishes live automatically.');
  };

  const handleDeleteBlog = (postId) => {
    if (posts.length <= 1) {
      setStatusError('Keep at least one blog post published on your Blogs page.');
      return;
    }
    editSeqRef.current += 1;
    setDirty(true);
    delete rawImageFilesRef.current[postId];
    setPosts((prev) => {
      const next = prev.filter((item) => item.id !== postId);
      postsRef.current = next;
      return next;
    });
    if (openedPostId === postId) {
      setOpenedPostId(null);
    }
    void persistNow('manual');
  };

  const handleMoveBlog = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= posts.length) return;
    editSeqRef.current += 1;
    setDirty(true);
    setPosts((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      postsRef.current = next;
      return next;
    });
    void persistNow('manual');
  };

  const handleAddSection = (e) => {
    e.preventDefault();
    const clean = newSectionInput.trim();
    if (!clean) return;
    if (clean.toLowerCase() === 'all') {
      setStatusError('"All" is reserved for showing every blog article.');
      return;
    }
    const existingMatch = categories.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (existingMatch) {
      setFilterSection(existingMatch);
      if (activePost) updateActiveField('category', existingMatch);
      setNewSectionInput('');
      setStatusMessage(`Section "${existingMatch}" already exists — selected it.`);
      return;
    }

    editSeqRef.current += 1;
    setDirty(true);
    setCategories((prev) => {
      const next = [...prev, clean];
      categoriesRef.current = next;
      return next;
    });
    if (activePost) {
      updateActiveField('category', clean);
    } else {
      scheduleAutoSave(400, 'auto');
    }
    setNewSectionInput('');
    setStatusError('');
    setStatusMessage(`Added section "${clean}" and synced live.`);
  };

  const handleRemoveSection = (sectionName) => {
    if (categories.length <= 1) {
      setStatusError('At least one blog section must remain.');
      return;
    }
    const nextCategories = categories.filter((c) => c !== sectionName);
    const fallbackCat = nextCategories[0];
    editSeqRef.current += 1;
    setDirty(true);
    categoriesRef.current = nextCategories;
    setCategories(nextCategories);
    setPosts((prev) => {
      const next = prev.map((post) =>
        post.category === sectionName ? { ...post, category: fallbackCat } : post
      );
      postsRef.current = next;
      return next;
    });
    if (filterSection === sectionName) {
      setFilterSection('All');
    }
    void persistNow('manual');
  };

  const handlePickCoverImage = async (file) => {
    if (!activePost || !file || !String(file.type || '').startsWith('image/')) {
      setStatusError('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    setIsUploadingPhoto(true);
    setStatusError('');
    setStatusMessage('Preparing image & pushing live automatically...');
    try {
      const optimized = await compressBlogCoverPhoto(file);
      const dataUrl = await readImageFileExact(optimized);
      rawImageFilesRef.current[activePost.id] = optimized;

      editSeqRef.current += 1;
      setDirty(true);
      setPosts((prev) => {
        const next = prev.map((item) =>
          item.id === activePost.id ? { ...item, coverImage: dataUrl } : item
        );
        postsRef.current = next;
        return next;
      });

      // Immediately upload and publish live without requiring any extra Save click
      await persistNow('image');
    } catch {
      setStatusError('Could not read or upload the selected image file. Please try another photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const insertSnippetIntoDescription = (snippet) => {
    if (!activePost) return;
    const el = descriptionRef.current;
    const current = String(activePost.description || '');
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const prefix = start > 0 && !current.slice(0, start).endsWith('\n') ? '\n\n' : '';
      const nextText = `${current.slice(0, start)}${prefix}${snippet}${current.slice(end)}`;
      updateActiveField('description', nextText);
      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + prefix.length + snippet.length;
        el.setSelectionRange(cursor, cursor);
      });
      return;
    }
    const separator = current.trim() ? '\n\n' : '';
    updateActiveField('description', `${current.trim()}${separator}${snippet}`);
  };

  const handleAutoBeautify = () => {
    if (!activePost) return;
    const beautified = autoBeautifyPersonalText(activePost.description || '');
    updateActiveField('description', beautified);
    setStatusMessage('Article content auto-formatted and syncing live...');
  };

  const handleManualPublish = (e) => {
    e?.preventDefault?.();
    void persistNow('manual');
  };

  return (
    <div className="blogs-admin-root">
      {/* ─── HEADER BAR ─── */}
      <div className="blogs-admin-topbar">
        <div>
          <span className="blogs-admin-eyebrow">Blog Studio · Auto-Live Sync</span>
          <h3>All Blog Images &amp; Descriptions ({posts.length})</h3>
          <p>
            Tap any blog image card below to open it. Click the opened photo to choose a new image from your files — it updates &amp; goes live automatically.
          </p>
        </div>

        <div className="blogs-admin-topbar-actions">
          <button
            type="button"
            className="btn btn-gold"
            onClick={handleCreateBlog}
            disabled={isSaving || isUploadingPhoto}
          >
            <i className="fa fa-plus" /> Add New Blog
          </button>
          <button
            type="button"
            className="blogs-admin-publish-btn"
            onClick={handleManualPublish}
            disabled={isSaving || isUploadingPhoto}
          >
            <i
              className={`fa ${
                isSaving || isUploadingPhoto
                  ? 'fa-spinner fa-spin'
                  : dirty
                    ? 'fa-cloud-upload-alt'
                    : 'fa-check-circle'
              }`}
            />{' '}
            {isSaving || isUploadingPhoto
              ? 'Publishing Live...'
              : dirty
                ? 'Save & Publish Live *'
                : 'Live Synced'}
          </button>
          {onViewBlogsPage && (
            <button
              type="button"
              className="blogs-admin-view-btn"
              onClick={onViewBlogsPage}
            >
              <i className="fa fa-external-link-alt" /> View Live Blogs
            </button>
          )}
        </div>
      </div>

      {(statusMessage || statusError) && (
        <div
          className={`blogs-admin-banner ${statusError ? 'is-error' : 'is-success'}`}
          role="status"
        >
          <i className={`fa ${statusError ? 'fa-exclamation-circle' : 'fa-check-circle'}`} />
          <span>{statusError || statusMessage}</span>
          {onViewBlogsPage && !statusError && (
            <button type="button" onClick={onViewBlogsPage}>
              Open Blogs Page →
            </button>
          )}
        </div>
      )}

      {/* ─── SECTIONS FILTER + ADD SECTION BAR ─── */}
      <div className="blogs-sections-toolbar">
        <div className="blogs-section-pills" role="tablist" aria-label="Filter blogs by section">
          <button
            type="button"
            role="tab"
            aria-selected={filterSection === 'All'}
            className={`blogs-section-chip ${filterSection === 'All' ? 'active' : ''}`}
            onClick={() => setFilterSection('All')}
          >
            All ({posts.length})
          </button>
          {categories.map((cat) => {
            const countInCat = posts.filter((p) => p.category === cat).length;
            return (
              <div
                key={cat}
                className={`blogs-section-chip-wrap ${filterSection === cat ? 'active' : ''}`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filterSection === cat}
                  className="blogs-section-chip-label"
                  onClick={() => setFilterSection(cat)}
                >
                  {cat} <span>({countInCat})</span>
                </button>
                {categories.length > 1 && (
                  <button
                    type="button"
                    className="blogs-section-chip-del"
                    aria-label={`Remove section ${cat}`}
                    title={`Delete section "${cat}"`}
                    onClick={() => handleRemoveSection(cat)}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form className="blogs-section-add-form" onSubmit={handleAddSection}>
          <input
            type="text"
            value={newSectionInput}
            onChange={(e) => setNewSectionInput(e.target.value)}
            placeholder="New section (e.g. Commercial)"
            aria-label="New blog section name"
          />
          <button type="submit" disabled={!newSectionInput.trim()}>
            + Add Section
          </button>
        </form>
      </div>

      {/* ─── STEP 1: ALL BLOG IMAGES & DESCRIPTIONS GALLERY GRID ─── */}
      {filteredPosts.length === 0 ? (
        <div className="blogs-admin-empty">
          No blogs in <strong>{filterSection}</strong> yet.
          <button type="button" onClick={handleCreateBlog}>
            + Add First Blog in {filterSection}
          </button>
        </div>
      ) : (
        <div className="blogs-gallery-grid">
          {filteredPosts.map((post) => {
            const fullIndex = posts.findIndex((p) => p.id === post.id);
            const isOpened = openedPostId === post.id;
            return (
              <article
                key={post.id}
                role="button"
                tabIndex={0}
                className={`blogs-gallery-card ${isOpened ? 'active' : ''}`}
                onClick={() => handleOpenBlog(post.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenBlog(post.id);
                  }
                }}
              >
                <div className="blogs-gallery-media">
                  <img src={post.coverImage} alt={post.title} loading="lazy" />
                  <span className="blogs-list-rank">#{fullIndex + 1}</span>
                  <span className="blogs-gallery-cat">{post.category}</span>

                  <div
                    className="blogs-gallery-card-actions"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      title="Move earlier"
                      aria-label="Move blog earlier"
                      disabled={fullIndex <= 0 || isSaving}
                      onClick={() => handleMoveBlog(fullIndex, -1)}
                    >
                      <i className="fa fa-arrow-left" />
                    </button>
                    <button
                      type="button"
                      title="Move later"
                      aria-label="Move blog later"
                      disabled={fullIndex >= posts.length - 1 || isSaving}
                      onClick={() => handleMoveBlog(fullIndex, 1)}
                    >
                      <i className="fa fa-arrow-right" />
                    </button>
                    <button
                      type="button"
                      className="is-danger"
                      title={`Delete ${post.title}`}
                      aria-label={`Delete ${post.title}`}
                      disabled={posts.length <= 1 || isSaving}
                      onClick={() => handleDeleteBlog(post.id)}
                    >
                      <i className="fa fa-trash-alt" />
                    </button>
                  </div>

                  <div className="blogs-gallery-hover-pill">
                    <i className="fa fa-expand-alt" /> Open &amp; Edit
                  </div>
                </div>

                <div className="blogs-gallery-body">
                  <h4>{post.title || 'Untitled Article'}</h4>
                  <p>{post.excerpt || 'Click to add a description below this blog image.'}</p>
                  <div className="blogs-gallery-foot">
                    <span>{post.date} · {post.readTime || '3 min read'}</span>
                    <span className="blogs-gallery-edit-link">
                      Edit Image &amp; Text <i className="fa fa-pen" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ─── STEP 2: CLICKED BLOG EXPANDED POP-UP MODAL (CLICK IMAGE -> FILES -> AUTO-LIVE) ─── */}
      {activePost && (
        <div
          className="blogs-editor-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blogModalEditorHeading"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEditorModal();
          }}
        >
          <div className="blogs-editor-modal">
            <div className="blogs-popup-header">
              <div className="blogs-popup-badges">
                <button
                  type="button"
                  className="blogs-modal-back-btn"
                  onClick={closeEditorModal}
                >
                  <i className="fa fa-arrow-left" /> All Blog Images
                </button>
                <span className="blogs-popup-tag">{activePost.category}</span>
                <span className="blogs-popup-readtime">
                  <i className="fa fa-clock" /> {parsedPreview?.readTime || activePost.readTime}
                </span>
                <span className={`blogs-sync-pill ${isSaving || isUploadingPhoto ? 'is-syncing' : dirty ? 'is-dirty' : 'is-live'}`}>
                  <i
                    className={`fa ${
                      isSaving || isUploadingPhoto
                        ? 'fa-spinner fa-spin'
                        : dirty
                          ? 'fa-pen'
                          : 'fa-check-circle'
                    }`}
                  />{' '}
                  {isUploadingPhoto
                    ? 'Uploading Photo...'
                    : isSaving
                      ? 'Saving Live...'
                      : dirty
                        ? 'Auto-saving...'
                        : 'Live on Site'}
                </span>
              </div>

              <div className="blogs-modal-right-controls">
                <div className="blogs-popup-mode-toggle">
                  <button
                    type="button"
                    className={previewMode === 'split' ? 'active' : ''}
                    onClick={() => setPreviewMode('split')}
                  >
                    Edit + Preview
                  </button>
                  <button
                    type="button"
                    className={previewMode === 'preview' ? 'active' : ''}
                    onClick={() => setPreviewMode('preview')}
                  >
                    Full Preview
                  </button>
                </div>

                <button
                  type="button"
                  className="blogs-modal-close-btn"
                  aria-label="Close blog editor"
                  onClick={closeEditorModal}
                >
                  &times;
                </button>
              </div>
            </div>

            {(statusMessage || statusError) && (
              <div
                className={`blogs-admin-banner ${statusError ? 'is-error' : 'is-success'}`}
                role="status"
              >
                <i className={`fa ${statusError ? 'fa-exclamation-circle' : 'fa-check-circle'}`} />
                <span>{statusError || statusMessage}</span>
                {onViewBlogsPage && !statusError && (
                  <button type="button" onClick={onViewBlogsPage}>
                    View Live Blogs →
                  </button>
                )}
              </div>
            )}

            {/* DIRECT CLICKABLE BLOG IMAGE -> OPENS FILES -> AUTO-LIVE ON UPLOAD */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="team-file-input"
              aria-label="Select new blog image from files"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) void handlePickCoverImage(picked);
                e.target.value = '';
              }}
            />

            <div
              role="button"
              tabIndex={0}
              className={`blogs-popup-image-stage ${isDraggingPhoto ? 'dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onPaste={(e) => {
                const files = extractImagesFromClipboardData(e.clipboardData);
                if (files[0]) {
                  e.preventDefault();
                  void handlePickCoverImage(files[0]);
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
                setIsDraggingPhoto(true);
              }}
              onDragLeave={() => setIsDraggingPhoto(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingPhoto(false);
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) void handlePickCoverImage(dropped);
              }}
            >
              <img src={activePost.coverImage} alt={activePost.title} />
              <div className="blogs-popup-image-overlay">
                <span>
                  <i className={`fa ${isUploadingPhoto ? 'fa-spinner fa-spin' : 'fa-folder-open'}`} />{' '}
                  {isUploadingPhoto
                    ? 'Uploading Photo & Going Live...'
                    : 'Click Image to Open Files & Replace Photo (Auto-Publishes Live)'}
                </span>
              </div>
            </div>

            {previewMode !== 'preview' && (
              <>
                <div className="blogs-popup-fields-grid">
                  <div className="blogs-field blogs-field--wide">
                    <label id="blogModalEditorHeading" htmlFor="blogTitleInput">
                      Blog Headline / Title
                    </label>
                    <input
                      id="blogTitleInput"
                      type="text"
                      value={activePost.title}
                      onChange={(e) => updateActiveField('title', e.target.value)}
                      placeholder="Enter a compelling blog title..."
                    />
                  </div>

                  <div className="blogs-field blogs-field--wide">
                    <label htmlFor="blogCardExcerptInput">
                      Description Below Image (Shown Directly Under Photo on Blogs Page)
                    </label>
                    <textarea
                      id="blogCardExcerptInput"
                      rows={3}
                      value={activePost.excerpt || ''}
                      onChange={(e) => updateActiveField('excerpt', e.target.value)}
                      placeholder="Write the description that appears directly below this blog image..."
                    />
                  </div>

                  <div className="blogs-field">
                    <label htmlFor="blogSectionSelect">Section / Category</label>
                    <select
                      id="blogSectionSelect"
                      value={activePost.category}
                      onChange={(e) => updateActiveField('category', e.target.value)}
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="blogs-field">
                    <label htmlFor="blogDateInput">Publish Date</label>
                    <input
                      id="blogDateInput"
                      type="text"
                      value={activePost.date}
                      onChange={(e) => updateActiveField('date', e.target.value)}
                      placeholder="e.g. December 2026"
                    />
                  </div>

                  <div className="blogs-field">
                    <label htmlFor="blogAuthorInput">Author Name</label>
                    <input
                      id="blogAuthorInput"
                      type="text"
                      value={activePost.author}
                      onChange={(e) => updateActiveField('author', e.target.value)}
                      placeholder="e.g. Abhimanyu Kumar"
                    />
                  </div>

                  <div className="blogs-field">
                    <label htmlFor="blogAuthorRoleInput">Author Title / Role</label>
                    <input
                      id="blogAuthorRoleInput"
                      type="text"
                      value={activePost.authorRole}
                      onChange={(e) => updateActiveField('authorRole', e.target.value)}
                      placeholder="e.g. Founder & Architect"
                    />
                  </div>
                </div>

                {/* FULL ARTICLE BODY EDITOR */}
                <div className="blogs-description-editor-box">
                  <div className="blogs-description-head">
                    <div>
                      <label htmlFor="blogPersonalDescription">
                        Full Article Body &amp; Sections (Opened When Visitor Clicks "Read Article")
                      </label>
                      <span>
                        Write naturally or insert subheadings, bullet takeaways &amp; studio tips.
                      </span>
                    </div>

                    <div className="blogs-format-toolbar">
                      <button
                        type="button"
                        onClick={() =>
                          insertSnippetIntoDescription('## Section Heading\nWrite your detailed thought here...')
                        }
                      >
                        + Heading
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertSnippetIntoDescription('- Key design or architectural point...')
                        }
                      >
                        + Bullet Point
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertSnippetIntoDescription('Pro Tip: Practical guidance for homeowners...')
                        }
                      >
                        + Studio Tip
                      </button>
                      <button
                        type="button"
                        className="is-magic"
                        onClick={handleAutoBeautify}
                      >
                        <i className="fa fa-magic" /> Auto-Beautify
                      </button>
                    </div>
                  </div>

                  <textarea
                    id="blogPersonalDescription"
                    ref={descriptionRef}
                    rows={7}
                    value={activePost.description || ''}
                    onChange={(e) => updateActiveField('description', e.target.value)}
                    placeholder="Add detailed sections ('## Heading'), studio tips ('Pro Tip: ...'), and takeaways ('- Point')..."
                  />
                </div>
              </>
            )}

            {/* AUTOMATIC POLISHED UI LIVE PREVIEW */}
            {parsedPreview && (
              <div className="blogs-live-preview-shell">
                <div className="blogs-live-preview-label">
                  <span>
                    <i className="fa fa-sparkles" /> Live Blog Preview
                  </span>
                  <small>{parsedPreview.wordCount} words · {parsedPreview.readTime}</small>
                </div>

                <div className="blogs-live-preview-card">
                  <div className="blogs-live-preview-meta">
                    <span>{activePost.category}</span>
                    <span>·</span>
                    <span>{activePost.date}</span>
                    <span>·</span>
                    <span>{parsedPreview.readTime}</span>
                  </div>
                  <h4>{activePost.title || 'Untitled Studio Insight'}</h4>
                  <p className="blogs-live-preview-byline">
                    By <strong>{activePost.author}</strong> ({activePost.authorRole})
                  </p>

                  {(activePost.excerpt || parsedPreview.lead || parsedPreview.excerpt) && (
                    <blockquote className="blogs-live-preview-lead">
                      {activePost.excerpt || parsedPreview.lead || parsedPreview.excerpt}
                    </blockquote>
                  )}

                  {parsedPreview.sections.map((sec, idx) => (
                    <div key={`${sec.heading}-${idx}`} className="blogs-live-preview-section">
                      <h5>{sec.heading}</h5>
                      {String(sec.body || '')
                        .split('\n\n')
                        .filter(Boolean)
                        .map((para, pIdx) => (
                          <p key={pIdx}>{para}</p>
                        ))}
                    </div>
                  ))}

                  {parsedPreview.tip && (
                    <div className="blogs-live-preview-tip">
                      <strong><i className="fa fa-lightbulb" /> Studio Tip</strong>
                      <p>{parsedPreview.tip}</p>
                    </div>
                  )}

                  {parsedPreview.highlights.length > 0 && (
                    <div className="blogs-live-preview-takeaways">
                      <strong>Key Studio Takeaways</strong>
                      <ul>
                        {parsedPreview.highlights.map((item, idx) => (
                          <li key={idx}>
                            <i className="fa fa-check" /> <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* BOTTOM ACTION BAR */}
            <div className="blogs-popup-footer-actions">
              <div className="blogs-popup-footer-left">
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={handleManualPublish}
                  disabled={isSaving || isUploadingPhoto}
                >
                  <i className={`fa ${isSaving || isUploadingPhoto ? 'fa-spinner fa-spin' : 'fa-check'}`} />{' '}
                  {isSaving || isUploadingPhoto ? 'Publishing Live...' : 'Save & Publish Live'}
                </button>
                <button
                  type="button"
                  className="blogs-admin-view-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSaving || isUploadingPhoto}
                >
                  <i className="fa fa-folder-open" /> Change Image from Files
                </button>
              </div>
              <button
                type="button"
                className="blogs-admin-del-btn"
                onClick={() => handleDeleteBlog(activePost.id)}
                disabled={posts.length <= 1 || isSaving || isUploadingPhoto}
              >
                <i className="fa fa-trash" /> Delete Blog
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
