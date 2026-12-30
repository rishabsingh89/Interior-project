import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import '../styles/blogs-admin.css';
import {
  deduplicateProjects,
  getStoredAdminPassword,
  readImageFileExact,
} from '../data/latestProjectsStore';
import {
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_BLOG_POSTS,
  buildUniqueBlogSlug,
  fetchCloudBlogsState,
  normalizeBlogPostRecord,
  slugifyBlogText,
} from '../data/blogsStore';
import {
  deriveRoomLabel,
  extractImagesFromClipboardData,
  isSupportedProjectImageFile,
  readImagesFromNavigatorClipboard,
} from '../data/showcaseProjectsStore';
import {
  autoBeautifyPersonalText,
  blogPostToRawDescription,
  parseSmartBlogDescription,
} from '../utils/blogFormatter';

async function optimizeBlogUploadPhoto(file) {
  if (!file || !String(file.type || '').startsWith('image/') || file.size <= 300 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxW = 1600;
    const maxH = 1200;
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
      const baseName = String(file.name || 'blog-photo').replace(/\.[^.]+$/, '');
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

function hydrateBlogPost(post, fallbackCategory) {
  const normalized = normalizeBlogPostRecord(post, 0) || {};
  const description = blogPostToRawDescription(post, { includeExcerpt: false });
  return {
    ...normalized,
    id: normalized.id || post?.id || `blog-${Date.now()}`,
    slug: normalized.slug || slugifyBlogText(post?.slug || post?.title || post?.id),
    status: normalized.status || 'published',
    category: post?.category || fallbackCategory || 'Architecture',
    title: String(post?.title || '').trim(),
    excerpt: String(post?.excerpt || '').trim(),
    description,
    coverImage: normalized.coverImage || post?.coverImage || '/hero/hero-1-wide.webp',
    coverImageId: normalized.coverImageId || '',
    author: post?.author || 'efivestudio',
    authorRole: post?.authorRole || 'Founder & Architect',
    date: post?.date || getCurrentMonthYearLabel(),
    readTime: post?.readTime || '3 min read',
    seoTitle: String(post?.seoTitle || '').trim(),
    metaDescription: String(post?.metaDescription || '').trim(),
    imageAlt: String(post?.imageAlt || '').trim(),
    images: Array.isArray(normalized.images) ? normalized.images : [],
  };
}

function createBlankBlogDraft(defaultCategory = 'Architecture') {
  return {
    id: null,
    title: '',
    category: defaultCategory,
    date: getCurrentMonthYearLabel(),
    author: 'efivestudio',
    authorRole: 'Founder & Architect',
    slug: '',
    slugManuallyEdited: false,
    excerpt: '',
    description:
      '## Key Architectural Approach\n' +
      'Share practical planning insights, material specifications, and Vastu clarity here.\n\n' +
      'Pro Tip: Add an actionable studio tip for homeowners.\n\n' +
      'Key Takeaways:\n' +
      '- Point 1: Highlight spatial layout or natural light strategy.\n' +
      '- Point 2: Detail finish, durability, or cost control discipline.',
    seoTitle: '',
    metaDescription: '',
    imageAlt: '',
    images: [],
  };
}

function postToModalDraft(post, defaultCategory = 'Architecture') {
  const hydrated = hydrateBlogPost(post, defaultCategory);
  return {
    id: hydrated.id,
    title: hydrated.title,
    category: hydrated.category,
    date: hydrated.date,
    author: hydrated.author,
    authorRole: hydrated.authorRole,
    slug: hydrated.slug,
    slugManuallyEdited: Boolean(hydrated.slug),
    excerpt: hydrated.excerpt,
    description: hydrated.description,
    seoTitle: hydrated.seoTitle,
    metaDescription: hydrated.metaDescription,
    imageAlt: hydrated.imageAlt,
    images: (hydrated.images || []).map((img, i) => ({
      id: img.id || `blog-img-${Date.now()}-${i}`,
      image: img.image,
      label: img.label || img.title || (i === 0 ? 'Cover Image' : `Photo ${i + 1}`),
      title: img.title || img.label || (i === 0 ? 'Cover Image' : `Photo ${i + 1}`),
      caption: img.caption || '',
      alt: img.alt || '',
    })),
  };
}

export default function BlogsAdminManager({
  blogState,
  existingLibrary = [],
  passwordFallback = '',
  onSaveBlogs,
  onViewBlogsPage,
  onViewBlogArticle,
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
    initialPosts.map((p) => hydrateBlogPost(p, initialCategories[0]))
  );
  const [filterSection, setFilterSection] = useState('All');
  const [newSectionInput, setNewSectionInput] = useState('');

  // Modal Create / Edit state (mirrors ShowcaseProjectBuilder)
  const [modalOpen, setModalOpen] = useState(false);
  const [modalFocusSection, setModalFocusSection] = useState('all'); // 'all' | 'photos' | 'details'
  const [draft, setDraft] = useState(() => createBlankBlogDraft(initialCategories[0]));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState('reader'); // 'reader' | 'card'
  const [formErrors, setFormErrors] = useState([]);

  // Drag / paste / reorder / library states
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);
  const [dragReorderIdx, setDragReorderIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);

  // Quick Inline Card Edit state
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDraft, setInlineDraft] = useState({
    title: '',
    category: 'Architecture',
    date: '',
    author: '',
    authorRole: '',
    excerpt: '',
    description: '',
  });
  const [isSavingInline, setIsSavingInline] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Persistence & Pipeline Status
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [bannerStatus, setBannerStatus] = useState(null); // { type, text, slug }
  const [pipelineInfo, setPipelineInfo] = useState({
    checked: false,
    cloudConfigured: false,
    githubConfigured: false,
    deployHookConfigured: false,
    lastCommitSha: '',
    lastCommitUrl: '',
  });

  const rawFileMapRef = useRef({});
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceTargetIdxRef = useRef(-1);
  const descriptionRef = useRef(null);
  const photosSectionRef = useRef(null);
  const detailsSectionRef = useRef(null);

  useEffect(() => {
    const nextCats =
      Array.isArray(blogState?.categories) && blogState.categories.length > 0
        ? blogState.categories
        : DEFAULT_BLOG_CATEGORIES;
    const nextPosts =
      Array.isArray(blogState?.posts) && blogState.posts.length > 0
        ? blogState.posts
        : DEFAULT_BLOG_POSTS;
    setCategories(nextCats);
    setPosts(nextPosts.map((p) => hydrateBlogPost(p, nextCats[0])));
  }, [blogState]);

  useEffect(() => {
    let active = true;
    fetchCloudBlogsState({ includeDrafts: true, password: passwordFallback }).then((state) => {
      if (!active) return;
      setPipelineInfo((prev) => ({
        ...prev,
        checked: true,
        cloudConfigured: Boolean(state.cloudConfigured),
        githubConfigured: Boolean(state.githubConfigured),
        deployHookConfigured: Boolean(state.deployHookConfigured),
      }));
    });
    return () => {
      active = false;
    };
  }, [passwordFallback]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) {
        if (previewOpen) setPreviewOpen(false);
        else setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, previewOpen, isSaving]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    if (modalFocusSection === 'photos' && photosSectionRef.current) {
      photosSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (modalFocusSection === 'details' && detailsSectionRef.current) {
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return undefined;
  }, [modalOpen, modalFocusSection]);

  const publishedCount = useMemo(
    () => posts.filter((p) => p?.status !== 'draft').length,
    [posts]
  );
  const draftCount = posts.length - publishedCount;

  const filteredPosts = useMemo(() => {
    if (filterSection === 'All') return posts;
    return posts.filter((p) => p.category === filterSection);
  }, [posts, filterSection]);

  const parsedModalPreview = useMemo(() => {
    return parseSmartBlogDescription(draft.description || '', draft.excerpt || '');
  }, [draft.description, draft.excerpt]);

  const recordPipelineResult = useCallback((saveResult) => {
    if (!saveResult) return;
    setPipelineInfo((prev) => ({
      ...prev,
      checked: true,
      cloudConfigured: Boolean(saveResult.cloudConfigured),
      githubConfigured: Boolean(saveResult.githubConfigured),
      deployHookConfigured: Boolean(saveResult.deployHookConfigured),
      lastCommitSha: saveResult.githubCommitSha || prev.lastCommitSha,
      lastCommitUrl: saveResult.githubCommitUrl || prev.lastCommitUrl,
    }));
  }, []);

  const persistBlogCollection = useCallback(
    async (nextCategories, nextPosts, { onProgress } = {}) => {
      const activePassword = getStoredAdminPassword() || passwordFallback;
      const filesSnapshot = { ...rawFileMapRef.current };
      const saved = await onSaveBlogs(
        {
          categories: nextCategories,
          posts: nextPosts,
          imageFilesMap: filesSnapshot,
        },
        activePassword,
        { onProgress }
      );
      Object.keys(filesSnapshot).forEach((k) => {
        if (rawFileMapRef.current[k] === filesSnapshot[k]) {
          delete rawFileMapRef.current[k];
        }
      });
      if (saved?.posts) {
        const finalCats = saved.categories || nextCategories;
        setCategories(finalCats);
        setPosts(saved.posts.map((p) => hydrateBlogPost(p, finalCats[0])));
      }
      recordPipelineResult(saved);
      return saved;
    },
    [onSaveBlogs, passwordFallback, recordPipelineResult]
  );

  // ─── OPEN / ADD / EDIT MODAL ───
  const handleOpenAddModal = () => {
    setInlineEditId(null);
    const defaultCat = filterSection !== 'All' ? filterSection : categories[0] || 'Architecture';
    setDraft(createBlankBlogDraft(defaultCat));
    setFormErrors([]);
    setPreviewOpen(false);
    setShowLibraryPicker(false);
    setModalFocusSection('all');
    setModalOpen(true);
  };

  const handleOpenEditModal = (post, focus = 'photos') => {
    setInlineEditId(null);
    setDraft(postToModalDraft(post, categories[0]));
    setFormErrors([]);
    setPreviewOpen(false);
    setShowLibraryPicker(false);
    setModalFocusSection(focus);
    setModalOpen(true);
  };

  const updateDraftField = (field, value) => {
    setFormErrors([]);
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'slug') {
        next.slugManuallyEdited = true;
      } else if (!prev.slugManuallyEdited && field === 'title') {
        next.slug = slugifyBlogText(value || 'studio-article');
      }
      return next;
    });
  };

  // ─── MULTI-PHOTO / FOLDER / DRAG / CLIPBOARD / MEDIA POOL UPLOAD ───
  const addCandidateFiles = useCallback(
    async (fileList) => {
      const rawFiles = Array.from(fileList || []);
      if (rawFiles.length === 0) return;

      const validFiles = rawFiles.filter((f) => isSupportedProjectImageFile(f));
      const rejectedCount = rawFiles.length - validFiles.length;

      if (validFiles.length === 0) {
        setFormErrors(['Unsupported image format. Please choose JPG, JPEG, PNG, or WEBP files only.']);
        return;
      }

      setFormErrors([]);
      setBannerStatus({ type: 'info', text: `Preparing ${validFiles.length} blog image preview(s)...` });

      try {
        const currentImages = draft.images || [];
        const candidates = [];
        for (let i = 0; i < validFiles.length; i += 1) {
          const file = validFiles[i];
          const optimized = await optimizeBlogUploadPhoto(file);
          const dataUrl = await readImageFileExact(optimized);
          const id = `blog-img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
          rawFileMapRef.current[id] = optimized;
          const label =
            currentImages.length === 0 && i === 0
              ? 'Cover Image'
              : deriveRoomLabel(file.name, currentImages.length + i);
          candidates.push({
            id,
            image: dataUrl,
            label,
            title: label,
            caption: '',
            alt: `${draft.title || 'Efive Studio Blog'} — ${label}`,
          });
        }

        const merged = [...currentImages, ...candidates];
        const { uniqueProjects } = await deduplicateProjects(merged);
        const existingIds = new Set(currentImages.map((img) => img.id));
        const keptNew = uniqueProjects
          .filter((img) => !existingIds.has(img.id))
          .map((img) => candidates.find((c) => c.id === img.id) || img);

        setDraft((prev) => ({
          ...prev,
          images: [...prev.images, ...keptNew],
        }));

        const skippedDupes = validFiles.length - keptNew.length;
        const notes = [`Added ${keptNew.length} blog photo preview${keptNew.length === 1 ? '' : 's'}.`];
        if (skippedDupes > 0) notes.push(`Skipped ${skippedDupes} duplicate(s).`);
        if (rejectedCount > 0) notes.push(`Ignored ${rejectedCount} unsupported file(s).`);
        setBannerStatus({ type: 'success', text: notes.join(' ') });
      } catch (err) {
        setFormErrors([err?.message || 'Could not read selected image files.']);
      }
    },
    [draft.images, draft.title]
  );

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onPaste = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const files = extractImagesFromClipboardData(e.clipboardData);
      if (files.length > 0) {
        e.preventDefault();
        void addCandidateFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [modalOpen, addCandidateFiles]);

  const handlePasteButton = async () => {
    try {
      const files = await readImagesFromNavigatorClipboard();
      if (files.length === 0) {
        setFormErrors(['Clipboard has no image. Copy a photo and press Ctrl+V inside the upload box.']);
        return;
      }
      await addCandidateFiles(files);
    } catch {
      setFormErrors(['Click inside the upload box and press Ctrl+V to paste copied photos directly.']);
    }
  };

  const handleAddFromLibrary = (libItem) => {
    if (!libItem?.image) return;
    if (draft.images.some((img) => img.image === libItem.image)) {
      setFormErrors(['This Media Pool image is already added to the blog gallery.']);
      return;
    }
    const id = `blog-lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextTitle =
      draft.images.length === 0
        ? 'Cover Image'
        : libItem.title || `Photo ${String(draft.images.length + 1).padStart(2, '0')}`;
    setDraft((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          id,
          image: libItem.image,
          label: nextTitle,
          title: nextTitle,
          caption: '',
          alt: `${prev.title || 'Efive Studio Journal'} — ${nextTitle}`,
        },
      ],
    }));
  };

  const handleMakeCoverImage = (idx) => {
    if (idx <= 0 || idx >= draft.images.length) return;
    setDraft((prev) => {
      const next = [...prev.images];
      const [picked] = next.splice(idx, 1);
      return { ...prev, images: [picked, ...next] };
    });
  };

  const handleMoveDraftImage = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= draft.images.length || fromIdx === toIdx) return;
    setDraft((prev) => {
      const next = [...prev.images];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, images: next };
    });
  };

  const handleUpdateGalleryField = (imgId, field, value) => {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.map((item) => {
        if (item.id !== imgId) return item;
        const updated = { ...item, [field]: value };
        if (field === 'title') updated.label = value;
        if (field === 'label') updated.title = value;
        return updated;
      }),
    }));
  };

  const handleRemoveDraftImage = (imgId) => {
    delete rawFileMapRef.current[imgId];
    setDraft((prev) => ({
      ...prev,
      images: prev.images.filter((img) => img.id !== imgId),
    }));
  };

  const handleTriggerReplacePhoto = (idx) => {
    replaceTargetIdxRef.current = idx;
    replaceInputRef.current?.click();
  };

  const handleReplacePhotoFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const idx = replaceTargetIdxRef.current;
    replaceTargetIdxRef.current = -1;
    if (!file || idx < 0) return;

    if (!isSupportedProjectImageFile(file)) {
      setFormErrors(['Replacement failed: only JPG, JPEG, PNG, and WEBP images are supported.']);
      return;
    }

    try {
      const optimized = await optimizeBlogUploadPhoto(file);
      const dataUrl = await readImageFileExact(optimized);
      const newId = `blog-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      rawFileMapRef.current[newId] = optimized;
      setDraft((prev) => ({
        ...prev,
        images: prev.images.map((item, itemIdx) =>
          itemIdx === idx ? { ...item, id: newId, image: dataUrl } : item
        ),
      }));
    } catch {
      setFormErrors(['Could not replace selected photo. Please try another file.']);
    }
  };

  // ─── DESCRIPTION FORMAT HELPERS ───
  const insertSnippetIntoDescription = (snippet) => {
    const el = descriptionRef.current;
    const current = String(draft.description || '');
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const prefix = start > 0 && !current.slice(0, start).endsWith('\n') ? '\n\n' : '';
      const nextText = `${current.slice(0, start)}${prefix}${snippet}${current.slice(end)}`;
      updateDraftField('description', nextText);
      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + prefix.length + snippet.length;
        el.setSelectionRange(cursor, cursor);
      });
      return;
    }
    const separator = current.trim() ? '\n\n' : '';
    updateDraftField('description', `${current.trim()}${separator}${snippet}`);
  };

  const handleAutoBeautify = () => {
    const beautified = autoBeautifyPersonalText(draft.description || '');
    updateDraftField('description', beautified);
  };

  // ─── VALIDATE + BUILD + PUBLISH / SAVE AS DRAFT ───
  const validateForAction = (targetStatus) => {
    const errors = [];
    if (!String(draft.title || '').trim()) {
      errors.push('Blog Headline / Title is required.');
    }
    if (!Array.isArray(draft.images) || draft.images.length === 0) {
      errors.push('Add at least 1 Blog Cover Photo (JPG, JPEG, PNG, or WEBP).');
    }
    if (targetStatus === 'published') {
      if (!String(draft.excerpt || '').trim() && !String(draft.description || '').trim()) {
        errors.push('Write either a Short Description below the image or Full Blog Description before publishing.');
      }
      if (!String(draft.category || '').trim()) {
        errors.push('Section / Category is required.');
      }
    }
    setFormErrors(errors);
    return errors.length === 0;
  };

  const buildPostFromDraft = (targetStatus) => {
    const existing = posts.find((p) => p.id === draft.id);
    const title = String(draft.title || 'Untitled Studio Insight').trim();
    const desiredSlug = draft.slug || existing?.slug || slugifyBlogText(title);
    const uniqueSlug = existing
      ? slugifyBlogText(desiredSlug) || existing.slug || existing.id
      : buildUniqueBlogSlug(desiredSlug, posts, '');
    const postId = draft.id || uniqueSlug || `blog-${Date.now()}`;
    const cleanExcerpt = String(draft.excerpt || '').trim();
    const parsed = parseSmartBlogDescription(draft.description || '', cleanExcerpt);
    const coverImg = draft.images[0] || {
      id: `${postId}-cover`,
      image: '/hero/hero-1-wide.webp',
      alt: title,
    };
    const nowIso = new Date().toISOString();
    const resolvedPublishedAt =
      targetStatus === 'published' ? existing?.publishedAt || nowIso : existing?.publishedAt || '';

    const normalizedCat = String(draft.category || categories[0] || 'Architecture').trim();
    const nextCats = categories.some((c) => c.toLowerCase() === normalizedCat.toLowerCase())
      ? categories
      : [...categories, normalizedCat];

    const record = {
      id: postId,
      slug: uniqueSlug,
      status: targetStatus,
      category: normalizedCat,
      title,
      excerpt: cleanExcerpt || parsed.excerpt || '',
      description: String(draft.description || '').trim(),
      sections: parsed.sections.length > 0 ? parsed.sections : existing?.sections || [],
      highlights: parsed.highlights.length > 0 ? parsed.highlights : existing?.highlights || [],
      tip: parsed.tip || '',
      readTime: parsed.readTime || '3 min read',
      coverImage: coverImg.image,
      coverImageId: coverImg.id,
      seoTitle: String(draft.seoTitle || '').trim(),
      metaDescription: String(draft.metaDescription || '').trim(),
      imageAlt: String(draft.imageAlt || coverImg.alt || title).trim(),
      author: String(draft.author || 'efivestudio').trim(),
      authorRole: String(draft.authorRole || 'Founder & Architect').trim(),
      date: String(draft.date || getCurrentMonthYearLabel()).trim(),
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
      ...(resolvedPublishedAt ? { publishedAt: resolvedPublishedAt } : {}),
      images: draft.images.map((img, i) => ({
        id: img.id,
        image: img.image,
        label: String(img.title || img.label || '').trim(),
        title: String(img.title || img.label || '').trim(),
        caption: String(img.caption || '').trim(),
        alt: String(img.alt || `${title} — Photo ${i + 1}`).trim(),
      })),
    };

    return { record, nextCats };
  };

  const handlePersistModal = async (targetStatus) => {
    if (!validateForAction(targetStatus)) return;
    const { record, nextCats } = buildPostFromDraft(targetStatus);
    const exists = posts.some((p) => p.id === record.id);
    const nextPosts = exists
      ? posts.map((p) => (p.id === record.id ? record : p))
      : [record, ...posts];

    setIsSaving(true);
    setUploadProgress({ current: 0, total: record.images.length, label: 'Uploading blog media...' });

    try {
      const saveResult = await persistBlogCollection(nextCats, nextPosts, {
        onProgress: ({ current, total, label }) => {
          setUploadProgress({ current, total, label });
        },
      });

      const savedList = Array.isArray(saveResult?.posts) ? saveResult.posts : nextPosts;
      const savedItem = savedList.find((p) => p.id === record.id) || record;
      const pubTotal = savedList.filter((p) => p?.status !== 'draft').length;

      setModalOpen(false);
      setPreviewOpen(false);

      if (targetStatus === 'draft') {
        setBannerStatus({
          type: 'info',
          text: `"${savedItem.title}" saved as Draft (hidden from public website, synced safely in Studio storage).`,
        });
      } else {
        const ghNote =
          saveResult?.githubSynced && saveResult?.githubCommitSha
            ? ` Pushed to GitHub (${saveResult.githubCommitSha.slice(0, 7)}) & triggered Vercel auto-deploy.`
            : saveResult?.githubSynced
              ? ' Pushed to GitHub & triggered Vercel auto-deploy.'
              : '';
        setBannerStatus({
          type: 'success',
          text: `"${savedItem.title}" is now LIVE! (${pubTotal} published blog articles).${ghNote}`,
          slug: savedItem.slug || savedItem.id,
        });
      }
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError?.();
      } else {
        setFormErrors([err?.message || 'Unable to save blog article. Please try again.']);
      }
    } finally {
      setIsSaving(false);
      setUploadProgress(null);
    }
  };

  // ─── CARD ACTIONS (PUBLISH/UNPUBLISH, SWAP COVER, MOVE, INLINE EDIT, DELETE) ───
  const handleTogglePublish = async (post) => {
    const nextStatus = post.status === 'draft' ? 'published' : 'draft';
    const nowIso = new Date().toISOString();
    const nextPosts = posts.map((p) =>
      p.id === post.id
        ? {
            ...p,
            status: nextStatus,
            updatedAt: nowIso,
            ...(nextStatus === 'published' ? { publishedAt: p.publishedAt || nowIso } : {}),
          }
        : p
    );
    try {
      const saveResult = await persistBlogCollection(categories, nextPosts);
      const savedList = Array.isArray(saveResult?.posts) ? saveResult.posts : nextPosts;
      const pubTotal = savedList.filter((p) => p?.status !== 'draft').length;
      const ghNote =
        saveResult?.githubSynced && saveResult?.githubCommitSha
          ? ` (GitHub ${saveResult.githubCommitSha.slice(0, 7)} & Vercel triggered)`
          : '';
      setBannerStatus({
        type: nextStatus === 'published' ? 'success' : 'info',
        text:
          nextStatus === 'published'
            ? `"${post.title}" is now Published Live! (${pubTotal} live articles)${ghNote}`
            : `"${post.title}" moved to Draft (hidden from public site).${ghNote}`,
        slug: nextStatus === 'published' ? post.slug || post.id : '',
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not update publish status.' });
    }
  };

  const handleQuickSwapCover = async (post, imgIdx) => {
    if (imgIdx <= 0 || !post?.images?.[imgIdx]) return;
    const copy = [...post.images];
    const [picked] = copy.splice(imgIdx, 1);
    const reordered = [picked, ...copy];
    const nextPosts = posts.map((p) =>
      p.id === post.id
        ? {
            ...p,
            coverImage: picked.image,
            coverImageId: picked.id,
            images: reordered,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    try {
      const saveResult = await persistBlogCollection(categories, nextPosts);
      setBannerStatus({
        type: 'success',
        text: `Updated Main Cover Image for "${post.title}"${saveResult?.githubSynced ? ' & pushed to GitHub.' : '.'}`,
        slug: post.status !== 'draft' ? post.slug || post.id : '',
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not swap cover image.' });
    }
  };

  const handleMoveBlog = async (index, delta) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= posts.length) return;
    const next = [...posts];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    try {
      const saveResult = await persistBlogCollection(categories, next);
      setBannerStatus({
        type: 'success',
        text: `Reordered "${moved.title}"${saveResult?.githubSynced ? ' & synced to GitHub.' : '.'}`,
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not reorder blogs.' });
    }
  };

  const handleDeleteBlog = async (postId, label) => {
    if (posts.length <= 1) {
      setBannerStatus({ type: 'error', text: 'Keep at least one blog post in Studio Blog storage.' });
      setConfirmDeleteId(null);
      return;
    }
    delete rawFileMapRef.current[postId];
    const nextPosts = posts.filter((p) => p.id !== postId);
    try {
      await persistBlogCollection(categories, nextPosts);
      setConfirmDeleteId(null);
      if (inlineEditId === postId) setInlineEditId(null);
      setBannerStatus({ type: 'info', text: `Deleted "${label}" & updated live website.` });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not delete blog.' });
    }
  };

  const startInlineEdit = (post) => {
    setInlineEditId(post.id);
    setInlineDraft({
      title: post.title || '',
      category: post.category || categories[0] || 'Architecture',
      date: post.date || '',
      author: post.author || '',
      authorRole: post.authorRole || '',
      excerpt: post.excerpt || '',
      description: post.description || '',
    });
  };

  const handleSaveInlineDetails = async (e, postId) => {
    e.preventDefault();
    setIsSavingInline(true);
    try {
      const nextPosts = posts.map((post) => {
        if (post.id !== postId) return post;
        const cleanExcerpt = String(inlineDraft.excerpt || '').trim();
        const parsed = parseSmartBlogDescription(inlineDraft.description || '', cleanExcerpt);
        return {
          ...post,
          title: String(inlineDraft.title || post.title).trim(),
          category: String(inlineDraft.category || post.category).trim(),
          date: String(inlineDraft.date || post.date).trim(),
          author: String(inlineDraft.author || post.author).trim(),
          authorRole: String(inlineDraft.authorRole || post.authorRole).trim(),
          excerpt: cleanExcerpt || parsed.excerpt || post.excerpt,
          description: String(inlineDraft.description || '').trim(),
          sections: parsed.sections.length > 0 ? parsed.sections : post.sections,
          highlights: parsed.highlights.length > 0 ? parsed.highlights : post.highlights,
          tip: parsed.tip || '',
          readTime: parsed.readTime || post.readTime,
          updatedAt: new Date().toISOString(),
        };
      });
      const saveResult = await persistBlogCollection(categories, nextPosts);
      setInlineEditId(null);
      setBannerStatus({
        type: 'success',
        text: `Saved & published details for "${inlineDraft.title}"${saveResult?.githubSynced ? ' (pushed to GitHub & Vercel).' : '.'}`,
        slug: saveResult?.posts?.find((p) => p.id === postId)?.slug || '',
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not update blog details.' });
    } finally {
      setIsSavingInline(false);
    }
  };

  // ─── SECTION / CATEGORY ADD & REMOVE ───
  const handleAddSection = async (e) => {
    e.preventDefault();
    const clean = newSectionInput.trim();
    if (!clean) return;
    if (clean.toLowerCase() === 'all') {
      setBannerStatus({ type: 'error', text: '"All" is reserved for displaying every blog article.' });
      return;
    }
    const match = categories.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (match) {
      setFilterSection(match);
      setNewSectionInput('');
      return;
    }
    const nextCats = [...categories, clean];
    setNewSectionInput('');
    try {
      await persistBlogCollection(nextCats, posts);
      setBannerStatus({ type: 'success', text: `Added section "${clean}" and synced live.` });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not save new section.' });
    }
  };

  const handleRemoveSection = async (sectionName) => {
    if (categories.length <= 1) {
      setBannerStatus({ type: 'error', text: 'At least one blog section must remain.' });
      return;
    }
    const nextCats = categories.filter((c) => c !== sectionName);
    const fallbackCat = nextCats[0];
    const nextPosts = posts.map((p) => (p.category === sectionName ? { ...p, category: fallbackCat } : p));
    if (filterSection === sectionName) setFilterSection('All');
    try {
      await persistBlogCollection(nextCats, nextPosts);
      setBannerStatus({ type: 'info', text: `Removed section "${sectionName}" & updated live.` });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError?.();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not remove section.' });
    }
  };

  const previewBlogRecord =
    draft.images.length > 0 ? buildPostFromDraft('published').record : null;

  return (
    <div className="blogs-admin-root">
      {/* Backend & Auto-Deploy Status Strip (mirrors Latest Project Pipeline) */}
      {pipelineInfo.checked && (
        <div className="admin-sync-pipeline" role="status" aria-live="polite">
          <span className={`admin-sync-pill ${pipelineInfo.cloudConfigured ? 'is-ok' : 'is-warn'}`}>
            <i className={`fa ${pipelineInfo.cloudConfigured ? 'fa-check-circle' : 'fa-database'}`} />
            Storage: {pipelineInfo.cloudConfigured ? 'Vercel Blob Connected' : 'Server / Local Disk Mode'}
          </span>
          <span className={`admin-sync-pill ${pipelineInfo.githubConfigured ? 'is-ok' : 'is-warn'}`}>
            <i className={`fa ${pipelineInfo.githubConfigured ? 'fa-code-branch' : 'fa-info-circle'}`} />
            GitHub Auto-Post:{' '}
            {pipelineInfo.githubConfigured ? 'Connected (main)' : 'Optional (Set GITHUB_TOKEN)'}
          </span>
          <span className="admin-sync-pill is-ok">
            <i className="fa fa-newspaper" />
            Published: {publishedCount}
            {draftCount > 0 ? ` · Drafts: ${draftCount}` : ''}
          </span>
          {pipelineInfo.lastCommitUrl && (
            <a
              href={pipelineInfo.lastCommitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-sync-commit-link"
            >
              <i className="fab fa-github" /> Commit {pipelineInfo.lastCommitSha.slice(0, 7)}
            </a>
          )}
        </div>
      )}

      {/* Status Notification Banner */}
      {bannerStatus && (
        <div
          className={`admin-status-banner ${bannerStatus.type === 'error' ? 'is-error' : ''}`}
          role={bannerStatus.type === 'error' ? 'alert' : 'status'}
        >
          <div>
            <i
              className={`fa ${
                bannerStatus.type === 'error'
                  ? 'fa-exclamation-triangle'
                  : bannerStatus.type === 'info'
                    ? 'fa-info-circle'
                    : 'fa-check-circle'
              }`}
              style={{ marginRight: '0.55rem' }}
            />
            <span>{bannerStatus.text}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center' }}>
            {bannerStatus.slug && typeof onViewBlogArticle === 'function' && (
              <button
                type="button"
                onClick={() => onViewBlogArticle({ slug: bannerStatus.slug, id: bannerStatus.slug })}
              >
                Open Live Blog (/blogs/{bannerStatus.slug}) →
              </button>
            )}
            {onViewBlogsPage && (
              <button type="button" onClick={onViewBlogsPage}>
                View Blogs Page →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Header Row with Prominent "+ Add New Blog" Button beside Heading */}
      <div className="admin-gallery-header admin-portfolios-topbar">
        <div>
          <h2>
            Published Blog Articles <span>({publishedCount})</span>
            {draftCount > 0 && (
              <small className="admin-draft-count-pill">+{draftCount} Draft</small>
            )}
          </h2>
          <p>
            Publish unlimited blog articles with photo galleries &amp; descriptions — clicking{' '}
            <strong>Publish Live</strong> uploads photos, syncs to GitHub &amp; hosts live on Vercel at{' '}
            <code>/blogs/&lt;slug&gt;</code>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-gold admin-add-project-btn"
            onClick={handleOpenAddModal}
          >
            <i className="fa fa-plus" /> Add New Blog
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

      {/* Sections / Categories Filter + Add Section Bar */}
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
                    onClick={() => void handleRemoveSection(cat)}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form className="blogs-section-add-form" onSubmit={(e) => void handleAddSection(e)}>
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

      {/* Existing & Newly Created Blog Articles List (mirrors Project Portfolios Cards) */}
      {filteredPosts.length === 0 ? (
        <div className="lp-empty-state">
          <i className="fa fa-newspaper" />
          <h3>No Blogs in {filterSection}</h3>
          <p>Click &ldquo;+ Add New Blog&rdquo; above to add a blog with photos and description.</p>
          <button
            type="button"
            className="btn btn-gold"
            style={{ marginTop: '1rem' }}
            onClick={handleOpenAddModal}
          >
            <i className="fa fa-plus" /> Add New Blog
          </button>
        </div>
      ) : (
        <div className="admin-saved-projects-list">
          {filteredPosts.map((post) => {
            const fullIdx = posts.findIndex((p) => p.id === post.id);
            const isDraft = post.status === 'draft';
            const isInlineEditing = inlineEditId === post.id;
            const blogNumberLabel = `Blog ${String(fullIdx + 1).padStart(2, '0')}`;

            return (
              <div
                key={post.id}
                className={`admin-saved-project-card ${isDraft ? 'is-draft-card' : ''}`}
              >
                <div className="admin-saved-project-top">
                  <div className="admin-saved-card-heading">
                    {!isDraft && (
                      <span className={`admin-pos-badge ${fullIdx === 0 ? 'is-first' : ''}`}>
                        {fullIdx === 0 ? `${blogNumberLabel} · Latest` : blogNumberLabel}
                      </span>
                    )}
                    <span className={`admin-pub-status-badge ${isDraft ? 'is-draft' : 'is-live'}`}>
                      <i className={`fa ${isDraft ? 'fa-eye-slash' : 'fa-check-circle'}`} />{' '}
                      {isDraft ? 'Draft (Hidden)' : 'Published Live'}
                    </span>
                    <strong>{post.title || 'Untitled Blog Post'}</strong>
                    <span>
                      {post.category} · {(post.images || []).length} photo
                      {(post.images || []).length === 1 ? '' : 's'}
                    </span>
                    {!isDraft && typeof onViewBlogArticle === 'function' && (
                      <button
                        type="button"
                        className="admin-slug-link"
                        onClick={() => onViewBlogArticle(post)}
                        title="Open live blog article on website"
                      >
                        /blogs/{post.slug || post.id} ↗
                      </button>
                    )}
                  </div>

                  <div className="admin-draft-controls">
                    <button
                      type="button"
                      className={isDraft ? 'admin-publish-toggle-btn is-go-live' : 'admin-publish-toggle-btn'}
                      onClick={() => void handleTogglePublish(post)}
                      title={isDraft ? 'Publish Live to website & GitHub' : 'Unpublish (move to Draft)'}
                    >
                      <i className={`fa ${isDraft ? 'fa-upload' : 'fa-eye-slash'}`} />{' '}
                      {isDraft ? 'Publish Live' : 'Unpublish'}
                    </button>

                    <button type="button" onClick={() => handleOpenEditModal(post, 'photos')}>
                      <i className="fa fa-images" /> Edit Photos
                    </button>
                    <button
                      type="button"
                      onClick={() => (isInlineEditing ? setInlineEditId(null) : startInlineEdit(post))}
                    >
                      <i className={`fa ${isInlineEditing ? 'fa-times' : 'fa-sliders-h'}`} />{' '}
                      {isInlineEditing ? 'Close' : 'Edit Details'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(post, 'details')}
                      title="Open Full Blog Editor Modal"
                    >
                      <i className="fa fa-expand-alt" /> Full Editor
                    </button>
                    <button
                      type="button"
                      disabled={fullIdx <= 0}
                      onClick={() => void handleMoveBlog(fullIdx, -1)}
                      title="Move Up"
                    >
                      <i className="fa fa-arrow-up" />
                    </button>
                    <button
                      type="button"
                      disabled={fullIdx >= posts.length - 1}
                      onClick={() => void handleMoveBlog(fullIdx, 1)}
                      title="Move Down"
                    >
                      <i className="fa fa-arrow-down" />
                    </button>

                    {confirmDeleteId === post.id ? (
                      <div className="admin-delete-confirm">
                        <button
                          type="button"
                          className="danger"
                          onClick={() => void handleDeleteBlog(post.id, post.title)}
                        >
                          Confirm Delete
                        </button>
                        <button type="button" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="danger"
                        disabled={posts.length <= 1}
                        onClick={() => setConfirmDeleteId(post.id)}
                        title="Delete blog post"
                      >
                        <i className="fa fa-trash-alt" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Blog Photos Row with ★ Cover & Set Cover ★ Toggle */}
                <div className="admin-saved-project-thumbs">
                  {(post.images || []).map((img, iIdx) => (
                    <div key={img.id || img.image} className="admin-saved-thumb-item">
                      <img src={img.image} alt={img.alt || post.title} />
                      {iIdx === 0 ? (
                        <span className="admin-saved-cover-tag">★ Cover</span>
                      ) : (
                        <button
                          type="button"
                          className="admin-saved-set-cover-btn"
                          onClick={() => void handleQuickSwapCover(post, iIdx)}
                          title="Set as Main Cover Image"
                        >
                          Set Cover ★
                        </button>
                      )}
                      <span>{img.title || img.label || `Photo ${iIdx + 1}`}</span>
                    </div>
                  ))}
                </div>

                {/* Quick Summary or Inline Details Editor directly inside Card */}
                {!isInlineEditing ? (
                  <div className="admin-saved-details-box">
                    <div style={{ flex: 1 }}>
                      <div className="admin-saved-details-grid">
                        <div>
                          <small>Section</small>
                          <strong>{post.category || 'Architecture'}</strong>
                        </div>
                        <div>
                          <small>Date</small>
                          <strong>{post.date || 'Recent'}</strong>
                        </div>
                        <div>
                          <small>Read Time</small>
                          <strong>{post.readTime || '3 min read'}</strong>
                        </div>
                        <div>
                          <small>Author</small>
                          <strong>{post.author || 'efivestudio'}</strong>
                        </div>
                      </div>
                      {post.excerpt && (
                        <div className="admin-saved-details-excerpt">
                          {post.excerpt}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="admin-saved-details-edit-btn"
                      onClick={() => startInlineEdit(post)}
                    >
                      <i className="fa fa-pen" /> Edit Details
                    </button>
                  </div>
                ) : (
                  <form
                    className="admin-saved-details-editor"
                    onSubmit={(e) => void handleSaveInlineDetails(e, post.id)}
                  >
                    <div className="admin-saved-details-fields">
                      <div className="admin-builder-field">
                        <label>Blog Headline</label>
                        <input
                          type="text"
                          value={inlineDraft.title}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, title: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Section / Category</label>
                        <select
                          value={inlineDraft.category}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, category: e.target.value }))}
                        >
                          {categories.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div className="admin-builder-field">
                        <label>Publish Date</label>
                        <input
                          type="text"
                          value={inlineDraft.date}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, date: e.target.value }))}
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Author Name</label>
                        <input
                          type="text"
                          value={inlineDraft.author}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, author: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="admin-builder-field" style={{ marginTop: '0.75rem' }}>
                      <label>Short Description Below Cover Image</label>
                      <textarea
                        rows={2}
                        value={inlineDraft.excerpt}
                        onChange={(e) => setInlineDraft((d) => ({ ...d, excerpt: e.target.value }))}
                        placeholder="Summary shown below the photo on Blogs Page..."
                      />
                    </div>
                    <div className="admin-builder-field" style={{ marginTop: '0.75rem' }}>
                      <label>Full Article Description Body</label>
                      <textarea
                        rows={4}
                        value={inlineDraft.description}
                        onChange={(e) => setInlineDraft((d) => ({ ...d, description: e.target.value }))}
                        placeholder="Sections ('## Heading'), Studio Tips ('Pro Tip: ...'), and Bullet Takeaways ('- Point')..."
                      />
                    </div>
                    <div className="admin-saved-details-actions">
                      <button type="submit" className="btn btn-gold btn-sm" disabled={isSavingInline}>
                        <i className={`fa ${isSavingInline ? 'fa-spinner fa-spin' : 'fa-check'}`} />{' '}
                        {isSavingInline ? 'Publishing...' : 'Save & Publish Live'}
                      </button>
                      <button
                        type="button"
                        className="admin-tool-btn"
                        onClick={() => setInlineEditId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Animated Dynamic Add / Edit Blog Modal (mirrors ShowcaseProjectBuilder) */}
      {modalOpen && (
        <div
          className="admin-proj-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? `Edit ${draft.title}` : 'Add New Blog'}
          onClick={() => !isSaving && setModalOpen(false)}
        >
          <div className="admin-proj-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-proj-modal-header">
              <div>
                <span className="admin-proj-modal-kicker">
                  {draft.id
                    ? 'Edit Blog Article · Syncs Live Across Website, GitHub & Vercel'
                    : 'Create New Blog Post · Auto-Publishes Live & Triggers GitHub/Vercel'}
                </span>
                <h3>{draft.id ? `Editing ${draft.title || 'Blog Article'}` : 'Add New Blog Article'}</h3>
              </div>
              <button
                type="button"
                className="admin-proj-modal-close"
                aria-label="Close modal"
                disabled={isSaving}
                onClick={() => setModalOpen(false)}
              >
                &times;
              </button>
            </div>

            <div className="admin-proj-modal-body">
              {formErrors.length > 0 && (
                <div className="admin-error-box admin-modal-errors" role="alert">
                  <i className="fa fa-exclamation-triangle" />
                  <div>
                    <strong>Please complete the following before publishing:</strong>
                    <ul>
                      {formErrors.map((errMsg) => (
                        <li key={errMsg}>{errMsg}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Section 1: Blog Details & Rich Description */}
              <div ref={detailsSectionRef} className="admin-modal-section">
                <div className="admin-modal-section-head">
                  <h4>1. Blog Headline, Description &amp; Publishing Details</h4>
                  <span>Route Slug: <code>/blogs/{draft.slug || 'studio-article'}</code></span>
                </div>

                <div className="admin-builder-meta admin-builder-meta--details">
                  <div className="admin-builder-field" style={{ gridColumn: 'span 2' }}>
                    <label htmlFor="mBlogTitle">Blog Headline / Title *</label>
                    <input
                      id="mBlogTitle"
                      type="text"
                      value={draft.title}
                      onChange={(e) => updateDraftField('title', e.target.value)}
                      placeholder="e.g. Modern Villa Architectural Trends in Delhi NCR"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogCategory">Section / Category *</label>
                    <input
                      id="mBlogCategory"
                      type="text"
                      value={draft.category}
                      onChange={(e) => updateDraftField('category', e.target.value)}
                      list="blog-category-suggestions"
                      placeholder="Architecture"
                      required
                    />
                    <datalist id="blog-category-suggestions">
                      {categories.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogDate">Publish Date</label>
                    <input
                      id="mBlogDate"
                      type="text"
                      value={draft.date}
                      onChange={(e) => updateDraftField('date', e.target.value)}
                      placeholder="December 2026"
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogAuthor">Author Name</label>
                    <input
                      id="mBlogAuthor"
                      type="text"
                      value={draft.author}
                      onChange={(e) => updateDraftField('author', e.target.value)}
                      placeholder="efivestudio"
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogRole">Author Title / Role</label>
                    <input
                      id="mBlogRole"
                      type="text"
                      value={draft.authorRole}
                      onChange={(e) => updateDraftField('authorRole', e.target.value)}
                      placeholder="Founder & Architect"
                    />
                  </div>
                  <div className="admin-builder-field" style={{ gridColumn: 'span 2' }}>
                    <label htmlFor="mBlogSlug">Dynamic URL Slug</label>
                    <input
                      id="mBlogSlug"
                      type="text"
                      value={draft.slug}
                      onChange={(e) => updateDraftField('slug', e.target.value)}
                      placeholder="modern-villa-architectural-trends"
                    />
                  </div>
                </div>

                <div className="admin-builder-field" style={{ marginTop: '0.85rem' }}>
                  <label htmlFor="mBlogExcerpt">
                    Short Description Below Photo (Card Excerpt on Blogs Page)
                  </label>
                  <textarea
                    id="mBlogExcerpt"
                    rows={2}
                    value={draft.excerpt}
                    onChange={(e) => updateDraftField('excerpt', e.target.value)}
                    placeholder="Concise 1–2 line summary displayed directly underneath the cover photo..."
                  />
                </div>

                <div className="admin-builder-field" style={{ marginTop: '0.85rem' }}>
                  <div className="blogs-admin-format-row">
                    <label htmlFor="mBlogDescription">
                      Full Article Description Body * ({parsedModalPreview.wordCount} words · {parsedModalPreview.readTime})
                    </label>
                    <div className="blogs-format-toolbar">
                      <button
                        type="button"
                        onClick={() =>
                          insertSnippetIntoDescription('## Section Heading\nWrite your detailed architectural insights here...')
                        }
                      >
                        + Heading
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippetIntoDescription('- Key spatial or design point...')}
                      >
                        + Bullet Point
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippetIntoDescription('Pro Tip: Practical guidance for clients...')}
                      >
                        + Studio Tip
                      </button>
                      <button type="button" className="is-magic" onClick={handleAutoBeautify}>
                        <i className="fa fa-magic" /> Auto-Beautify
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="mBlogDescription"
                    ref={descriptionRef}
                    rows={6}
                    value={draft.description}
                    onChange={(e) => updateDraftField('description', e.target.value)}
                    placeholder="Use '## Heading' for sections, 'Pro Tip: ...' for callouts, and '- Point' for key takeaways..."
                  />
                </div>

                <div className="admin-modal-seo-grid">
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogSeoTitle">SEO Title</label>
                    <input
                      id="mBlogSeoTitle"
                      type="text"
                      value={draft.seoTitle}
                      onChange={(e) => updateDraftField('seoTitle', e.target.value)}
                      placeholder={`${draft.title || 'Architecture Journal'} | Efive Studio`}
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogMetaDesc">
                      Meta Description ({draft.metaDescription.length}/160)
                    </label>
                    <input
                      id="mBlogMetaDesc"
                      type="text"
                      value={draft.metaDescription}
                      onChange={(e) => updateDraftField('metaDescription', e.target.value)}
                      placeholder="Concise search snippet summary for Google..."
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mBlogAltText">Cover Image Alt Text</label>
                    <input
                      id="mBlogAltText"
                      type="text"
                      value={draft.imageAlt}
                      onChange={(e) => updateDraftField('imageAlt', e.target.value)}
                      placeholder="Descriptive alt text for cover photo"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Blog Photo Upload System & Reorderable Gallery */}
              <div ref={photosSectionRef} className="admin-modal-section">
                <div className="admin-modal-section-head">
                  <h4>2. Add Blog Cover Photo &amp; Gallery ({draft.images.length})</h4>
                  <span>Supports JPG, JPEG, PNG, WEBP · Drag cards to reorder</span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  className="team-file-input"
                  aria-label="Select multiple blog photos"
                  onChange={async (e) => {
                    const inputEl = e.currentTarget;
                    const picked = Array.from(inputEl.files || []);
                    await addCandidateFiles(picked);
                    inputEl.value = '';
                  }}
                />

                <input
                  ref={folderInputRef}
                  type="file"
                  webkitdirectory=""
                  directory=""
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
                  className="team-file-input"
                  aria-label="Select blog photos folder"
                  onChange={async (e) => {
                    const inputEl = e.currentTarget;
                    const picked = Array.from(inputEl.files || []);
                    await addCandidateFiles(picked);
                    inputEl.value = '';
                  }}
                />

                <input
                  ref={replaceInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
                  className="team-file-input"
                  aria-label="Replace selected blog photo"
                  onChange={handleReplacePhotoFile}
                />

                <div
                  role="button"
                  tabIndex={0}
                  className={`admin-dropzone ${isDraggingUpload ? 'dragging' : ''}`}
                  onClick={() => fileInputRef.current?.click()}
                  onPaste={(e) => {
                    const files = extractImagesFromClipboardData(e.clipboardData);
                    if (files.length > 0) {
                      e.preventDefault();
                      void addCandidateFiles(files);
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
                    setIsDraggingUpload(true);
                  }}
                  onDragLeave={() => setIsDraggingUpload(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingUpload(false);
                    void addCandidateFiles(e.dataTransfer.files);
                  }}
                >
                  <div className="admin-dropzone-icon">
                    <i className={`fa ${isSaving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`} />
                  </div>
                  <h3>Drop Blog Photos, Select Folder, or Paste (Ctrl+V)</h3>
                  <p>
                    Add cover photo and optional extra gallery views. Mark any photo as{' '}
                    <strong>★ Cover</strong>, edit titles &amp; captions, or pick from Media Pool.
                  </p>
                  <div className="admin-dropzone-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="admin-browse-pill"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <i className="fa fa-images" /> Select Photos
                    </button>
                    <button
                      type="button"
                      className="admin-paste-btn"
                      onClick={() => folderInputRef.current?.click()}
                    >
                      <i className="fa fa-folder-open" /> Select Folder
                    </button>
                    <button type="button" className="admin-paste-btn" onClick={handlePasteButton}>
                      <i className="fa fa-paste" /> Paste (Ctrl+V)
                    </button>
                    {existingLibrary.length > 0 && (
                      <button
                        type="button"
                        className="admin-paste-btn"
                        onClick={() => setShowLibraryPicker((s) => !s)}
                      >
                        <i className="fa fa-photo-video" />{' '}
                        {showLibraryPicker ? 'Hide Media Pool' : `Pick from Media Pool (${existingLibrary.length})`}
                      </button>
                    )}
                  </div>
                </div>

                {showLibraryPicker && existingLibrary.length > 0 && (
                  <div className="admin-draft-section" style={{ marginTop: '1rem' }}>
                    <div className="admin-draft-header">
                      <div>
                        <h4>Existing Studio Media Pool</h4>
                        <p>Click any photo to add it into this blog gallery.</p>
                      </div>
                    </div>
                    <div className="admin-saved-project-thumbs">
                      {existingLibrary.map((lib) => (
                        <button
                          key={lib.id}
                          type="button"
                          style={{ border: 'none', padding: 0, background: 'none', cursor: 'pointer' }}
                          title={`Add ${lib.title || 'photo'}`}
                          onClick={() => handleAddFromLibrary(lib)}
                        >
                          <img src={lib.image} alt={lib.title || 'Studio photo'} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {draft.images.length > 0 && (
                  <div className="admin-draft-grid" style={{ marginTop: '1rem' }}>
                    {draft.images.map((item, idx) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDragReorderIdx(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverIdx(idx);
                        }}
                        onDragLeave={() => {
                          if (dragOverIdx === idx) setDragOverIdx(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragReorderIdx !== null && dragReorderIdx !== idx) {
                            handleMoveDraftImage(dragReorderIdx, idx);
                          }
                          setDragReorderIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragReorderIdx(null);
                          setDragOverIdx(null);
                        }}
                        className={`admin-draft-card ${idx === 0 ? 'is-hero' : ''} ${
                          dragOverIdx === idx && dragReorderIdx !== idx ? 'is-drag-target' : ''
                        }`}
                      >
                        <div className="admin-draft-media">
                          <img src={item.image} alt={item.alt || item.title || `Blog photo ${idx + 1}`} />
                          {idx === 0 ? (
                            <span className="admin-draft-hero-badge">★ Cover Image</span>
                          ) : (
                            <span className="admin-draft-sub-badge">
                              Gallery #{String(idx + 1).padStart(2, '0')}
                            </span>
                          )}
                          <span className="admin-draft-drag-hint" title="Drag card to reorder">
                            <i className="fa fa-grip-vertical" />
                          </span>
                        </div>

                        <div className="admin-draft-body">
                          <input
                            type="text"
                            value={item.title || item.label || ''}
                            onChange={(e) => handleUpdateGalleryField(item.id, 'title', e.target.value)}
                            placeholder="Photo Label / Title"
                          />
                          <input
                            type="text"
                            value={item.caption || ''}
                            onChange={(e) => handleUpdateGalleryField(item.id, 'caption', e.target.value)}
                            placeholder="Photo Caption"
                          />
                          <input
                            type="text"
                            value={item.alt || ''}
                            onChange={(e) => handleUpdateGalleryField(item.id, 'alt', e.target.value)}
                            placeholder="Alt Text (SEO)"
                          />

                          <div className="admin-draft-controls">
                            {idx > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleMakeCoverImage(idx)}
                                title="Set as main Cover Image"
                              >
                                Cover ★
                              </button>
                            ) : (
                              <button type="button" disabled>
                                Main Cover
                              </button>
                            )}
                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                              <button
                                type="button"
                                onClick={() => handleTriggerReplacePhoto(idx)}
                                title="Replace Photo"
                              >
                                ↻
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveDraftImage(idx, idx - 1)}
                                title="Move Left"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.images.length - 1}
                                onClick={() => handleMoveDraftImage(idx, idx + 1)}
                                title="Move Right"
                              >
                                →
                              </button>
                              <button
                                type="button"
                                className="danger"
                                onClick={() => handleRemoveDraftImage(item.id)}
                                title="Remove photo"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Interactive Live Preview Panel */}
              {previewOpen && previewBlogRecord && (
                <div className="admin-modal-section admin-modal-preview-panel">
                  <div className="admin-modal-section-head">
                    <h4>Live Blog Preview</h4>
                    <div className="admin-preview-tabs">
                      <button
                        type="button"
                        className={previewTab === 'reader' ? 'active' : ''}
                        onClick={() => setPreviewTab('reader')}
                      >
                        Full Article (/blogs/{previewBlogRecord.slug})
                      </button>
                      <button
                        type="button"
                        className={previewTab === 'card' ? 'active' : ''}
                        onClick={() => setPreviewTab('card')}
                      >
                        Blogs Page Card
                      </button>
                      <button type="button" onClick={() => setPreviewOpen(false)}>
                        Close Preview ✕
                      </button>
                    </div>
                  </div>
                  <div className="admin-modal-preview-frame" style={{ padding: '1rem' }}>
                    {previewTab === 'card' ? (
                      <article className="blogs-preview-card-sample blog-card">
                        <div className="blog-card-media">
                          <img src={previewBlogRecord.coverImage} alt={previewBlogRecord.title} />
                          <span className="blog-category-badge">{previewBlogRecord.category}</span>
                        </div>
                        <div className="blog-card-body">
                          <div className="blog-meta-row">
                            <span><i className="fa fa-calendar" /> {previewBlogRecord.date}</span>
                            <span><i className="fa fa-clock" /> {previewBlogRecord.readTime}</span>
                          </div>
                          <h2 className="blog-card-title">{previewBlogRecord.title}</h2>
                          <p className="blog-card-excerpt">{previewBlogRecord.excerpt}</p>
                        </div>
                      </article>
                    ) : (
                      <div className="blogs-preview-reader-box">
                        <span className="modal-eyebrow">
                          {previewBlogRecord.category} · {previewBlogRecord.readTime}
                        </span>
                        <h3>{previewBlogRecord.title}</h3>
                        <p className="blog-reader-byline">
                          By <strong>{previewBlogRecord.author}</strong> ({previewBlogRecord.authorRole}) ·{' '}
                          {previewBlogRecord.date}
                        </p>
                        <img
                          className="blogs-preview-cover"
                          src={previewBlogRecord.coverImage}
                          alt={previewBlogRecord.title}
                        />
                        {previewBlogRecord.images.length > 1 && (
                          <div className="blogs-preview-gallery-thumbs">
                            {previewBlogRecord.images.map((img, i) => (
                              <img key={img.id || i} src={img.image} alt={img.alt || img.title} />
                            ))}
                          </div>
                        )}
                        {previewBlogRecord.excerpt && (
                          <p className="blog-reader-lead">{previewBlogRecord.excerpt}</p>
                        )}
                        {previewBlogRecord.sections.map((sec, idx) => (
                          <div key={`${sec.heading}-${idx}`} className="blog-reader-section">
                            {sec.heading && <h4>{sec.heading}</h4>}
                            {String(sec.body || '')
                              .split('\n\n')
                              .filter(Boolean)
                              .map((p, pIdx) => (
                                <p key={pIdx}>{p}</p>
                              ))}
                          </div>
                        ))}
                        {previewBlogRecord.tip && (
                          <div className="blog-reader-tip">
                            <strong><i className="fa fa-lightbulb" /> Studio Tip</strong>
                            <p>{previewBlogRecord.tip}</p>
                          </div>
                        )}
                        {previewBlogRecord.highlights.length > 0 && (
                          <div className="blog-reader-takeaways">
                            <strong>Key Studio Takeaways</strong>
                            <ul className="modal-list">
                              {previewBlogRecord.highlights.map((pt, i) => (
                                <li key={i}><i className="fa fa-check" /> {pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Modal Footer: Progress Bar + Draft / Preview / Publish Live */}
            <div className="admin-proj-modal-footer">
              <div className="admin-proj-modal-footer-left">
                {uploadProgress ? (
                  <div className="admin-upload-progress-wrap">
                    <div className="admin-upload-progress-text">
                      <i className="fa fa-spinner fa-spin" />{' '}
                      {uploadProgress.total > 0 && uploadProgress.current > 0
                        ? `Uploading image ${uploadProgress.current} of ${uploadProgress.total} (${uploadProgress.label})...`
                        : uploadProgress.label}
                    </div>
                    <div className="admin-upload-progress-bar">
                      <span
                        style={{
                          width:
                            uploadProgress.total > 0
                              ? `${Math.max(12, Math.round((uploadProgress.current / uploadProgress.total) * 100))}%`
                              : '65%',
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className="admin-auto-order-note">
                    <i className="fa fa-rocket" /> Publishing commits photos &amp; article to GitHub and triggers live Vercel deploy.
                  </span>
                )}
              </div>

              <div className="admin-proj-modal-actions">
                <button
                  type="button"
                  className="admin-tool-btn"
                  disabled={isSaving}
                  onClick={() => void handlePersistModal('draft')}
                >
                  <i className="fa fa-save" /> Save as Draft
                </button>
                <button
                  type="button"
                  className="admin-tool-btn"
                  disabled={isSaving || draft.images.length === 0}
                  onClick={() => {
                    if (!draft.images.length) {
                      setFormErrors(['Add at least 1 cover image first to preview the blog post.']);
                      return;
                    }
                    setPreviewOpen((v) => !v);
                  }}
                >
                  <i className="fa fa-eye" /> {previewOpen ? 'Hide Preview' : 'Preview Blog'}
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  disabled={isSaving}
                  onClick={() => void handlePersistModal('published')}
                >
                  <i className={`fa ${isSaving ? 'fa-spinner fa-spin' : 'fa-rocket'}`} />{' '}
                  {isSaving ? 'Publishing Live...' : 'Publish Live'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
