import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  deduplicateProjects,
  getStoredAdminPassword,
  readImageFileExact,
} from '../data/latestProjectsStore';
import {
  QUICK_ROOM_LABELS,
  buildUniqueProjectSlug,
  deriveRoomLabel,
  extractImagesFromClipboardData,
  fetchCloudShowcaseState,
  getShowcasePreviewFallback,
  isSupportedProjectImageFile,
  normalizeShowcaseProjectRecord,
  readImagesFromNavigatorClipboard,
  rememberShowcasePreviewFallback,
  slugifyProjectText,
} from '../data/showcaseProjectsStore';
import ProjectShowcase from './ProjectShowcase';
import ProjectDetailPage from './ProjectDetailPage';

const SUBTITLE_SUGGESTIONS = [
  'Architecture & Interior Design',
  'Louvered Timber Residence',
  'Complete Turnkey Villa',
  'Spatial Planning & Bespoke Interiors',
  'Commercial & Hospitality Architecture',
];

const PROJECT_TYPE_SUGGESTIONS = [
  'Bungalow',
  'Villa',
  'Luxury Villa',
  'Residence',
  'Farmhouse',
  'Apartment',
  'Penthouse',
  'Commercial',
  'Resort',
];

const CATEGORY_SUGGESTIONS = [
  'Residential',
  'Commercial',
  'Hospitality',
  'Institutional',
];

const LOCATION_SUGGESTIONS = [
  'Gurgaon, Delhi NCR',
  'Noida, Delhi NCR',
  'Greater Noida',
  'New Delhi',
  'Mumbai',
  'Bangalore',
];

const SCOPE_SUGGESTIONS = [
  'Design + Execution',
  'Architecture + Interiors',
  'Architecture & Facade',
  'Turnkey Execution',
  'Interior Design + BOQ',
];

function getNextProjectNumber(list = []) {
  let maxNum = Array.isArray(list) ? list.length : 0;
  for (const proj of list || []) {
    const match = String(proj?.projectNumber || proj?.code || '').match(/(\d+)/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `Project ${String(maxNum + 1).padStart(2, '0')}`;
}

async function optimizeUploadImage(file) {
  if (!file || !String(file.type || '').startsWith('image/') || file.size <= 220 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxW = 1280;
    const maxH = 1480;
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

    const webpBlob = await new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.86)
    );
    if (webpBlob && webpBlob.size > 0 && webpBlob.size < file.size) {
      const baseName = String(file.name || 'project').replace(/\.[^.]+$/, '');
      return new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' });
    }
  } catch {
    // Fallback cleanly to original file if canvas decode/encode fails
  }
  return file;
}

function createBlankDraft(list = []) {
  const nextNumber = getNextProjectNumber(list);
  return {
    id: null,
    projectNumber: nextNumber,
    projectName: '',
    projectTitle: 'Architecture & Interior Design',
    description: '',
    size: '',
    location: 'Gurgaon, Delhi NCR',
    projectType: 'Luxury Villa',
    category: 'Residential',
    scope: 'Design + Execution',
    slug: slugifyProjectText(nextNumber),
    slugManuallyEdited: false,
    seoTitle: '',
    metaDescription: '',
    imageAlt: '',
    bringToFirst: true,
    images: [],
  };
}

function projectToModalDraft(proj) {
  const num = proj.projectNumber || proj.code || 'Project';
  const name = proj.projectName || num;
  const title = proj.projectTitle || proj.subtitle || 'Architecture & Interior Design';
  const seededLegacyDesc =
    proj.description ||
    (proj.status !== 'draft'
      ? `${num} — ${title} crafted by Efive Studio in ${proj.location || 'Delhi NCR'}.`
      : '');
  return {
    id: proj.id,
    projectNumber: num,
    projectName: name,
    projectTitle: title,
    description: seededLegacyDesc,
    size: proj.size || '',
    location: proj.location || '',
    projectType: proj.projectType || '',
    category: proj.category || '',
    scope: proj.scope || '',
    slug: proj.slug || slugifyProjectText(`${num}-${name || title}`),
    slugManuallyEdited: Boolean(proj.slug),
    seoTitle: proj.seoTitle || '',
    metaDescription: proj.metaDescription || '',
    imageAlt: proj.imageAlt || '',
    bringToFirst: false,
    images: (proj.images || []).map((img, idx) => ({
      id: img.id || `sc-img-${Date.now()}-${idx}`,
      image: img.image,
      label: img.label || img.title || '',
      title: img.title || img.label || '',
      caption: img.caption || '',
      alt: img.alt || '',
    })),
  };
}

export default function ShowcaseProjectBuilder({
  showcaseProjects = [],
  existingLibrary = [],
  passwordFallback = '',
  onSaveShowcaseProjects,
  onViewShowcaseSection,
  onViewProjectDetail,
  onAuthError,
}) {
  const normalizedList = useMemo(
    () =>
      (Array.isArray(showcaseProjects) ? showcaseProjects : [])
        .map((p, i) => normalizeShowcaseProjectRecord(p, i))
        .filter(Boolean),
    [showcaseProjects]
  );

  const publishedProjects = useMemo(
    () => normalizedList.filter((p) => p.status !== 'draft'),
    [normalizedList]
  );
  const draftProjectsCount = normalizedList.length - publishedProjects.length;

  const [modalOpen, setModalOpen] = useState(false);
  const [modalFocusSection, setModalFocusSection] = useState('all'); // 'all' | 'photos' | 'details'
  const [draft, setDraft] = useState(() => createBlankDraft(normalizedList));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState('detail'); // 'detail' | 'card'
  const [formErrors, setFormErrors] = useState([]);

  const [isDraggingUpload, setIsDraggingUpload] = useState(false);
  const [dragReorderIdx, setDragReorderIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null); // { current, total, label }
  const [bannerStatus, setBannerStatus] = useState(null); // { type: 'success' | 'error' | 'info', text, slug }
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [pipelineInfo, setPipelineInfo] = useState({
    checked: false,
    cloudConfigured: false,
    githubConfigured: false,
    deployHookConfigured: false,
    lastCommitSha: '',
    lastCommitUrl: '',
  });

  // Inline quick-edit state for saved portfolio cards
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDraft, setInlineDraft] = useState({
    code: '',
    projectName: '',
    subtitle: '',
    description: '',
    location: '',
    size: '',
    projectType: '',
    category: '',
    scope: '',
  });
  const [isSavingInline, setIsSavingInline] = useState(false);

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceTargetIdxRef = useRef(-1);
  const photosSectionRef = useRef(null);
  const detailsSectionRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchCloudShowcaseState().then((state) => {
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
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) {
        if (previewOpen) {
          setPreviewOpen(false);
        } else {
          setModalOpen(false);
        }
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

  const recordPipelineResult = useCallback((saveResult) => {
    if (!saveResult) return;
    setPipelineInfo((prev) => ({
      ...prev,
      checked: true,
      cloudConfigured: Boolean(saveResult.cloudConfigured),
      githubConfigured: Boolean(saveResult.githubConfigured),
      lastCommitSha: saveResult.githubCommitSha || prev.lastCommitSha,
      lastCommitUrl: saveResult.githubCommitUrl || prev.lastCommitUrl,
    }));
  }, []);

  const handleOpenAddModal = () => {
    setInlineEditId(null);
    setDraft(createBlankDraft(normalizedList));
    setFormErrors([]);
    setPreviewOpen(false);
    setShowLibraryPicker(false);
    setModalFocusSection('all');
    setModalOpen(true);
  };

  const handleOpenEditModal = (project, focus = 'photos') => {
    setInlineEditId(null);
    setDraft(projectToModalDraft(project));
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
      } else if (
        !prev.slugManuallyEdited &&
        (field === 'projectNumber' || field === 'projectName' || field === 'projectTitle')
      ) {
        const autoSource = `${next.projectNumber}-${
          next.projectName && next.projectName !== next.projectNumber
            ? next.projectName
            : next.projectTitle || 'portfolio'
        }`;
        next.slug = slugifyProjectText(autoSource);
      }
      return next;
    });
  };

  const addCandidateFiles = useCallback(
    async (fileList) => {
      const rawFiles = Array.from(fileList || []);
      if (rawFiles.length === 0) return;

      const validFiles = rawFiles.filter((f) => isSupportedProjectImageFile(f));
      const rejectedCount = rawFiles.length - validFiles.length;

      if (validFiles.length === 0) {
        setFormErrors([
          'Unsupported file format detected. Please choose JPG, JPEG, PNG, or WEBP images only.',
        ]);
        return;
      }

      setFormErrors([]);
      setBannerStatus({
        type: 'info',
        text: `Preparing ${validFiles.length} image(s) preview...`,
      });

      try {
        const currentImages = draft.images || [];
        const candidates = [];
        for (let i = 0; i < validFiles.length; i += 1) {
          const file = validFiles[i];
          const optimized = await optimizeUploadImage(file);
          const dataUrl = await readImageFileExact(optimized);
          const id = `sc-img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
          const roomLabel = deriveRoomLabel(file.name, currentImages.length + i);
          rememberShowcasePreviewFallback(id, dataUrl);
          candidates.push({
            id,
            image: dataUrl,
            label: roomLabel,
            title: roomLabel,
            caption: '',
            alt: `${draft.projectName || draft.projectNumber || 'Efive Studio Project'} — ${roomLabel}`,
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
        const notes = [];
        notes.push(`Added ${keptNew.length} image preview${keptNew.length === 1 ? '' : 's'}.`);
        if (skippedDupes > 0) notes.push(`Skipped ${skippedDupes} duplicate(s).`);
        if (rejectedCount > 0) notes.push(`Ignored ${rejectedCount} unsupported file(s) (JPG/JPEG/PNG/WEBP only).`);
        setBannerStatus({ type: 'success', text: notes.join(' ') });
      } catch {
        setFormErrors(['Could not read one or more selected image files. Please try again.']);
      }
    },
    [draft.images, draft.projectName, draft.projectNumber]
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
        setFormErrors([
          'Clipboard has no direct bitmap image. Copy photos in your folder and press Ctrl+V inside the upload area.',
        ]);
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
      setFormErrors(['This image from Media Pool is already inside the current project gallery.']);
      return;
    }
    const id = `sc-lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextTitle =
      draft.images.length === 0
        ? 'Main Cover View'
        : libItem.title || `View ${String(draft.images.length + 1).padStart(2, '0')}`;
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
          alt: `${prev.projectName || prev.projectNumber} — ${nextTitle}`,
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
      setFormErrors(['Replacement failed: only JPG, JPEG, PNG, and WEBP formats are allowed.']);
      return;
    }

    try {
      const optimized = await optimizeUploadImage(file);
      const dataUrl = await readImageFileExact(optimized);
      const newId = `sc-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      rememberShowcasePreviewFallback(newId, dataUrl);
      setDraft((prev) => ({
        ...prev,
        images: prev.images.map((item, itemIdx) =>
          itemIdx === idx
            ? {
                ...item,
                id: newId,
                image: dataUrl,
              }
            : item
        ),
      }));
    } catch {
      setFormErrors(['Could not replace selected image. Please try another file.']);
    }
  };

  const validateForAction = (targetStatus) => {
    const errors = [];
    if (!String(draft.projectNumber || '').trim()) {
      errors.push('Project Number is required (e.g. Project 05).');
    }
    if (!Array.isArray(draft.images) || draft.images.length === 0) {
      errors.push('Upload at least 1 project image (JPG, JPEG, PNG, or WEBP).');
    }

    if (targetStatus === 'published') {
      if (!String(draft.projectName || '').trim()) {
        errors.push('Project Name is required before publishing live.');
      }
      if (!String(draft.projectTitle || '').trim()) {
        errors.push('Project Title / Subtitle is required before publishing live.');
      }
      if (!String(draft.description || '').trim()) {
        errors.push('Project Description is required before publishing live.');
      }
      if (!String(draft.size || '').trim()) {
        errors.push('Size (Sq Ft / Area) is required before publishing live.');
      }
      if (!String(draft.location || '').trim()) {
        errors.push('Location is required before publishing live.');
      }
      if (!String(draft.projectType || '').trim()) {
        errors.push('Project Type is required before publishing live.');
      }
      if (!String(draft.category || '').trim()) {
        errors.push('Category is required before publishing live.');
      }
      if (!String(draft.scope || '').trim()) {
        errors.push('Scope is required before publishing live.');
      }
    }

    setFormErrors(errors);
    return errors.length === 0;
  };

  const buildPayloadFromDraft = (targetStatus) => {
    const projectId = draft.id || `sc-proj-${Date.now()}`;
    const num = String(draft.projectNumber || getNextProjectNumber(normalizedList)).trim();
    const name = String(draft.projectName || num).trim();
    const title = String(draft.projectTitle || 'Architecture & Interior Design').trim();
    const desiredSlug =
      draft.slug || slugifyProjectText(`${num}-${name !== num ? name : title}`);
    const uniqueSlug = buildUniqueProjectSlug(desiredSlug, normalizedList, draft.id || '');
    const coverImg = draft.images[0] || {};
    const nowIso = new Date().toISOString();

    return {
      id: projectId,
      code: num,
      projectNumber: num,
      projectName: name,
      projectTitle: title,
      subtitle: title,
      slug: uniqueSlug,
      description: String(draft.description || '').trim(),
      size: String(draft.size || '').trim(),
      location: String(draft.location || '').trim(),
      projectType: String(draft.projectType || '').trim(),
      category: String(draft.category || '').trim(),
      scope: String(draft.scope || '').trim(),
      coverImage: coverImg.image || '',
      coverImageId: coverImg.id || '',
      seoTitle: String(draft.seoTitle || '').trim(),
      metaDescription: String(draft.metaDescription || '').trim(),
      imageAlt: String(draft.imageAlt || coverImg.alt || `${name} architectural view by Efive Studio`).trim(),
      status: targetStatus,
      createdAt:
        normalizedList.find((p) => p.id === projectId)?.createdAt || nowIso,
      updatedAt: nowIso,
      ...(targetStatus === 'published' ? { publishedAt: nowIso } : {}),
      images: draft.images.map((img, i) => ({
        id: img.id,
        image: img.image,
        label: String(img.title || img.label || '').trim(),
        title: String(img.title || img.label || '').trim(),
        caption: String(img.caption || '').trim(),
        alt: String(
          img.alt || `${name} — ${img.title || img.label || `View ${i + 1}`} by Efive Studio`
        ).trim(),
      })),
    };
  };

  const handlePersistModal = async (targetStatus) => {
    if (!validateForAction(targetStatus)) return;

    const projectPayload = buildPayloadFromDraft(targetStatus);
    const activePassword = getStoredAdminPassword() || passwordFallback;

    let nextList;
    if (draft.id) {
      const others = normalizedList.filter((p) => p.id !== draft.id);
      nextList = draft.bringToFirst
        ? [projectPayload, ...others]
        : normalizedList.map((p) => (p.id === draft.id ? projectPayload : p));
    } else {
      nextList = [projectPayload, ...normalizedList];
    }

    setIsSaving(true);
    setUploadProgress({ current: 0, total: projectPayload.images.length, label: 'Uploading project media...' });

    try {
      const saveResult = await onSaveShowcaseProjects(nextList, activePassword, {
        onProgress: ({ current, total, label }) => {
          setUploadProgress({ current, total, label });
        },
      });
      recordPipelineResult(saveResult);

      const savedProj =
        (saveResult?.projects || []).find((p) => p.id === projectPayload.id) || projectPayload;
      const publishedAfterSave = (saveResult?.projects || nextList).filter(
        (p) => p?.status !== 'draft'
      ).length;

      setModalOpen(false);
      setPreviewOpen(false);

      if (targetStatus === 'draft') {
        setBannerStatus({
          type: 'info',
          text: `"${savedProj.code}${savedProj.projectName && savedProj.projectName !== savedProj.code ? ` — ${savedProj.projectName}` : ''}" saved as Draft (hidden from public website, persisted safely in backend storage).`,
        });
      } else {
        const ghNote = saveResult?.githubSynced && saveResult?.githubCommitSha
          ? ` Pushed to GitHub (${saveResult.githubCommitSha.slice(0, 7)}) & triggered Vercel deploy.`
          : '';
        setBannerStatus({
          type: 'success',
          text: `"${savedProj.code}${savedProj.projectName && savedProj.projectName !== savedProj.code ? ` — ${savedProj.projectName}` : ''}" is now LIVE! Published portfolios updated to ${publishedAfterSave}.${ghNote}`,
          slug: savedProj.slug,
        });
      }
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setFormErrors([err?.message || 'Unable to save project to persistent storage. Please try again.']);
      }
    } finally {
      setIsSaving(false);
      setUploadProgress(null);
    }
  };

  const handleTogglePublishStatus = async (project) => {
    const nextStatus = project.status === 'draft' ? 'published' : 'draft';
    const nextList = normalizedList.map((p) =>
      p.id === project.id
        ? {
            ...p,
            status: nextStatus,
            updatedAt: new Date().toISOString(),
            ...(nextStatus === 'published' ? { publishedAt: new Date().toISOString() } : {}),
          }
        : p
    );
    try {
      const saveResult = await onSaveShowcaseProjects(
        nextList,
        getStoredAdminPassword() || passwordFallback
      );
      recordPipelineResult(saveResult);
      const countNow = (saveResult?.projects || nextList).filter((p) => p?.status !== 'draft').length;
      setBannerStatus({
        type: 'success',
        text:
          nextStatus === 'published'
            ? `"${project.code}" is now Published Live (${countNow} total published portfolios).`
            : `"${project.code}" has been Unpublished (saved as Draft — ${countNow} published portfolios visible publicly).`,
        slug: nextStatus === 'published' ? project.slug : '',
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setBannerStatus({ type: 'error', text: err?.message || 'Could not update publish status.' });
      }
    }
  };

  const handleQuickCoverOnSavedCard = async (project, imgIdx) => {
    if (imgIdx <= 0 || !project?.images?.[imgIdx]) return;
    const copyImages = [...project.images];
    const [picked] = copyImages.splice(imgIdx, 1);
    const reorderedImages = [picked, ...copyImages];
    const nextList = normalizedList.map((p) =>
      p.id === project.id
        ? {
            ...p,
            coverImage: picked.image,
            coverImageId: picked.id,
            images: reorderedImages,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    try {
      const saveResult = await onSaveShowcaseProjects(
        nextList,
        getStoredAdminPassword() || passwordFallback
      );
      recordPipelineResult(saveResult);
      setBannerStatus({
        type: 'success',
        text: `Updated Main Cover Image for "${project.code}" live.`,
        slug: project.status !== 'draft' ? project.slug : '',
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not update cover image.' });
    }
  };

  const handleMakeFirstSaved = async (index) => {
    if (index <= 0 || index >= normalizedList.length) return;
    const copy = [...normalizedList];
    const [picked] = copy.splice(index, 1);
    const reordered = [picked, ...copy];
    try {
      const saveResult = await onSaveShowcaseProjects(
        reordered,
        getStoredAdminPassword() || passwordFallback
      );
      recordPipelineResult(saveResult);
      setBannerStatus({
        type: 'success',
        text: `Moved "${picked.code}" to Position #1 — it now appears first on the website.`,
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not move project to #1.' });
    }
  };

  const handleReorderSaved = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= normalizedList.length) return;
    const copy = [...normalizedList];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    try {
      const saveResult = await onSaveShowcaseProjects(
        copy,
        getStoredAdminPassword() || passwordFallback
      );
      recordPipelineResult(saveResult);
      setBannerStatus({ type: 'success', text: 'Updated project portfolio display order live.' });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not reorder projects.' });
    }
  };

  const handleDeleteSaved = async (id, code) => {
    const next = normalizedList.filter((p) => p.id !== id);
    try {
      const saveResult = await onSaveShowcaseProjects(
        next,
        getStoredAdminPassword() || passwordFallback
      );
      recordPipelineResult(saveResult);
      setConfirmDeleteId(null);
      if (inlineEditId === id) setInlineEditId(null);
      setBannerStatus({
        type: 'info',
        text: `Removed "${code}" permanently from backend portfolios.`,
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not delete project.' });
    }
  };

  const startInlineEdit = (project) => {
    setInlineEditId(project.id);
    setInlineDraft({
      code: project.projectNumber || project.code || '',
      projectName: project.projectName || '',
      subtitle: project.projectTitle || project.subtitle || '',
      description: project.description || '',
      location: project.location || '',
      size: project.size || '',
      projectType: project.projectType || '',
      category: project.category || '',
      scope: project.scope || '',
    });
  };

  const handleSaveInlineDetails = async (e, projectId) => {
    e.preventDefault();
    setIsSavingInline(true);
    try {
      const nextList = normalizedList.map((proj) =>
        proj.id === projectId
          ? {
              ...proj,
              code: String(inlineDraft.code || proj.code).trim(),
              projectNumber: String(inlineDraft.code || proj.code).trim(),
              projectName: String(inlineDraft.projectName || inlineDraft.code || proj.code).trim(),
              projectTitle: String(inlineDraft.subtitle || proj.subtitle).trim(),
              subtitle: String(inlineDraft.subtitle || proj.subtitle).trim(),
              description: String(inlineDraft.description || '').trim(),
              location: String(inlineDraft.location || '').trim(),
              size: String(inlineDraft.size || '').trim(),
              projectType: String(inlineDraft.projectType || '').trim(),
              category: String(inlineDraft.category || '').trim(),
              scope: String(inlineDraft.scope || '').trim(),
              updatedAt: new Date().toISOString(),
            }
          : proj
      );
      const saveResult = await onSaveShowcaseProjects(
        nextList,
        getStoredAdminPassword() || passwordFallback
      );
      recordPipelineResult(saveResult);
      setInlineEditId(null);
      setBannerStatus({
        type: 'success',
        text: `Saved updated details for "${inlineDraft.code || 'Project'}" live.`,
      });
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') onAuthError();
      else setBannerStatus({ type: 'error', text: err?.message || 'Could not update project details.' });
    } finally {
      setIsSavingInline(false);
    }
  };

  const previewProject =
    draft.images.length > 0
      ? buildPayloadFromDraft('published')
      : null;

  return (
    <div>
      {/* Backend & Persistence Status Strip */}
      {pipelineInfo.checked && (
        <div className="admin-sync-pipeline" role="status" aria-live="polite">
          <span className={`admin-sync-pill ${pipelineInfo.cloudConfigured ? 'is-ok' : 'is-warn'}`}>
            <i className={`fa ${pipelineInfo.cloudConfigured ? 'fa-check-circle' : 'fa-database'}`} />
            Storage: {pipelineInfo.cloudConfigured ? 'Vercel Blob Connected' : 'Server / Local Disk Mode'}
          </span>
          <span className={`admin-sync-pill ${pipelineInfo.githubConfigured ? 'is-ok' : 'is-warn'}`}>
            <i className={`fa ${pipelineInfo.githubConfigured ? 'fa-code-branch' : 'fa-info-circle'}`} />
            GitHub Sync:{' '}
            {pipelineInfo.githubConfigured ? 'Connected (main)' : 'Optional (Set GITHUB_TOKEN)'}
          </span>
          <span className="admin-sync-pill is-ok">
            <i className="fa fa-layer-group" />
            Published: {publishedProjects.length}
            {draftProjectsCount > 0 ? ` · Drafts: ${draftProjectsCount}` : ''}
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

      {bannerStatus && (
        <div
          className={`admin-status-banner ${
            bannerStatus.type === 'error' ? 'is-error' : ''
          }`}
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
            {bannerStatus.slug && typeof onViewProjectDetail === 'function' && (
              <button
                type="button"
                onClick={() =>
                  onViewProjectDetail({
                    slug: bannerStatus.slug,
                    id: bannerStatus.slug,
                  })
                }
              >
                Open Case Study (/projects/{bannerStatus.slug}) →
              </button>
            )}
            <button type="button" onClick={onViewShowcaseSection}>
              View Homepage Section →
            </button>
          </div>
        </div>
      )}

      {/* Header Row with Prominent "+ Add New Project" Button beside Heading */}
      <div className="admin-gallery-header admin-portfolios-topbar">
        <div>
          <h2>
            Published Project Portfolios <span>({publishedProjects.length})</span>
            {draftProjectsCount > 0 && (
              <small className="admin-draft-count-pill">+{draftProjectsCount} Draft</small>
            )}
          </h2>
          <p>
            Manage unlimited architecture &amp; interior portfolios dynamically. Every project renders on the homepage
            slider and gets its own live detail route at <code>/projects/&lt;slug&gt;</code>.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-gold admin-add-project-btn"
          onClick={handleOpenAddModal}
        >
          <i className="fa fa-plus" /> Add New Project
        </button>
      </div>

      {/* Existing & Newly Created Project Portfolios List */}
      {normalizedList.length === 0 ? (
        <div className="lp-empty-state">
          <i className="fa fa-layer-group" />
          <h3>No Project Portfolios Created Yet</h3>
          <p>Click &ldquo;+ Add New Project&rdquo; above to upload your first project gallery and publish it live.</p>
          <button
            type="button"
            className="btn btn-gold"
            style={{ marginTop: '1rem' }}
            onClick={handleOpenAddModal}
          >
            <i className="fa fa-plus" /> Add New Project
          </button>
        </div>
      ) : (
        <div className="admin-saved-projects-list">
          {normalizedList.map((proj, idx) => {
            const isInlineEditing = inlineEditId === proj.id;
            const isDraft = proj.status === 'draft';
            const displayName =
              proj.projectName && proj.projectName !== proj.code ? ` — ${proj.projectName}` : '';

            return (
              <div
                key={proj.id}
                className={`admin-saved-project-card ${isDraft ? 'is-draft-card' : ''}`}
              >
                <div className="admin-saved-project-top">
                  <div className="admin-saved-card-heading">
                    <span className={`admin-pos-badge ${idx === 0 && !isDraft ? 'is-first' : ''}`}>
                      {idx === 0 && !isDraft ? '#1 · Shown First on Website' : `#${idx + 1} in Queue`}
                    </span>
                    <span className={`admin-pub-status-badge ${isDraft ? 'is-draft' : 'is-live'}`}>
                      <i className={`fa ${isDraft ? 'fa-eye-slash' : 'fa-check-circle'}`} />{' '}
                      {isDraft ? 'Draft (Hidden)' : 'Published Live'}
                    </span>
                    <strong>
                      {proj.projectNumber || proj.code}
                      {displayName}
                    </strong>
                    <span>
                      {proj.projectTitle || proj.subtitle} · {proj.images?.length || 0} photos
                    </span>
                    {!isDraft && proj.slug && typeof onViewProjectDetail === 'function' && (
                      <button
                        type="button"
                        className="admin-slug-link"
                        onClick={() => onViewProjectDetail(proj)}
                        title="Open live project detail page"
                      >
                        /projects/{proj.slug} ↗
                      </button>
                    )}
                  </div>

                  <div className="admin-draft-controls">
                    <button
                      type="button"
                      className={isDraft ? 'admin-publish-toggle-btn is-go-live' : 'admin-publish-toggle-btn'}
                      onClick={() => handleTogglePublishStatus(proj)}
                      title={isDraft ? 'Publish Live to website' : 'Unpublish (move to Draft)'}
                    >
                      <i className={`fa ${isDraft ? 'fa-upload' : 'fa-eye-slash'}`} />{' '}
                      {isDraft ? 'Publish Live' : 'Unpublish'}
                    </button>

                    {idx > 0 && (
                      <button
                        type="button"
                        className="admin-make-first-btn"
                        onClick={() => handleMakeFirstSaved(idx)}
                        title="Bring to Position #1 (first on screen)"
                      >
                        Make #1 ★
                      </button>
                    )}
                    <button type="button" onClick={() => handleOpenEditModal(proj, 'photos')}>
                      <i className="fa fa-images" /> Edit Photos
                    </button>
                    <button
                      type="button"
                      onClick={() => (isInlineEditing ? setInlineEditId(null) : startInlineEdit(proj))}
                    >
                      <i className={`fa ${isInlineEditing ? 'fa-times' : 'fa-sliders-h'}`} />{' '}
                      {isInlineEditing ? 'Close' : 'Edit Details'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(proj, 'details')}
                      title="Open Full Editor Modal (Description, SEO & Gallery)"
                    >
                      <i className="fa fa-expand-alt" /> Full Editor
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleReorderSaved(idx, -1)}
                      title="Move Up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === normalizedList.length - 1}
                      onClick={() => handleReorderSaved(idx, 1)}
                      title="Move Down"
                    >
                      ↓
                    </button>

                    {confirmDeleteId === proj.id ? (
                      <div className="admin-delete-confirm">
                        <button
                          type="button"
                          className="danger"
                          onClick={() => handleDeleteSaved(proj.id, proj.code)}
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
                        onClick={() => setConfirmDeleteId(proj.id)}
                        title="Delete project"
                      >
                        <i className="fa fa-trash-alt" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Project Images Row with Cover Badge, Change Cover & Alt/Caption */}
                <div className="admin-saved-project-thumbs">
                  {(proj.images || []).map((img, iIdx) => (
                    <div key={img.id || img.image} className="admin-saved-thumb-item">
                      <img
                        src={img.image}
                        alt={img.alt || img.label || proj.code}
                        onError={(e) => {
                          const fb = getShowcasePreviewFallback(img.id);
                          if (fb && e.currentTarget.src !== fb) e.currentTarget.src = fb;
                        }}
                      />
                      {iIdx === 0 ? (
                        <span className="admin-saved-cover-tag">★ Cover</span>
                      ) : (
                        <button
                          type="button"
                          className="admin-saved-set-cover-btn"
                          onClick={() => handleQuickCoverOnSavedCard(proj, iIdx)}
                          title="Set as Main Cover Image"
                        >
                          Set Cover ★
                        </button>
                      )}
                      <span>{img.title || img.label || `View ${iIdx + 1}`}</span>
                    </div>
                  ))}
                </div>

                {/* Project Details Box directly under every project's images */}
                {!isInlineEditing ? (
                  <div className="admin-saved-details-box">
                    <div className="admin-saved-details-grid">
                      <div>
                        <small>Size</small>
                        <strong>{proj.size || 'Not set'}</strong>
                      </div>
                      <div>
                        <small>Location</small>
                        <strong>{proj.location || 'Not set'}</strong>
                      </div>
                      <div>
                        <small>Project Type</small>
                        <strong>{proj.projectType || 'Not set'}</strong>
                      </div>
                      <div>
                        <small>Category</small>
                        <strong>{proj.category || 'Not set'}</strong>
                      </div>
                      <div>
                        <small>Scope</small>
                        <strong>{proj.scope || proj.subtitle || 'Not set'}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="admin-saved-details-edit-btn"
                      onClick={() => startInlineEdit(proj)}
                    >
                      <i className="fa fa-pen" /> Edit Details
                    </button>
                  </div>
                ) : (
                  <form
                    className="admin-saved-details-editor"
                    onSubmit={(e) => handleSaveInlineDetails(e, proj.id)}
                  >
                    <div className="admin-saved-details-fields">
                      <div className="admin-builder-field">
                        <label>Project Number</label>
                        <input
                          type="text"
                          value={inlineDraft.code}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, code: e.target.value }))}
                          required
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Project Name</label>
                        <input
                          type="text"
                          value={inlineDraft.projectName}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, projectName: e.target.value }))}
                          placeholder="e.g. Orchard House"
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Project Title</label>
                        <input
                          type="text"
                          value={inlineDraft.subtitle}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, subtitle: e.target.value }))}
                          list="sc-subtitle-list"
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Size</label>
                        <input
                          type="text"
                          value={inlineDraft.size}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, size: e.target.value }))}
                          placeholder="e.g. 10000 sqft"
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Location</label>
                        <input
                          type="text"
                          value={inlineDraft.location}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, location: e.target.value }))}
                          placeholder="e.g. Gurgaon, Delhi NCR"
                          list="sc-location-list"
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Project Type</label>
                        <input
                          type="text"
                          value={inlineDraft.projectType}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, projectType: e.target.value }))}
                          placeholder="e.g. Bungalow"
                          list="sc-type-list"
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Category</label>
                        <input
                          type="text"
                          value={inlineDraft.category}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, category: e.target.value }))}
                          placeholder="e.g. Residential"
                          list="sc-category-list"
                        />
                      </div>
                      <div className="admin-builder-field">
                        <label>Scope</label>
                        <input
                          type="text"
                          value={inlineDraft.scope}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, scope: e.target.value }))}
                          placeholder="e.g. Design + Execution"
                          list="sc-scope-list"
                        />
                      </div>
                    </div>
                    <div className="admin-builder-field" style={{ marginTop: '0.75rem' }}>
                      <label>Project Description</label>
                      <textarea
                        rows={2}
                        value={inlineDraft.description}
                        onChange={(e) => setInlineDraft((d) => ({ ...d, description: e.target.value }))}
                        placeholder="Describe spatial planning, materials, and design intent..."
                      />
                    </div>
                    <div className="admin-saved-details-actions">
                      <button type="submit" className="btn btn-gold btn-sm" disabled={isSavingInline}>
                        <i className={`fa ${isSavingInline ? 'fa-spinner fa-spin' : 'fa-check'}`} /> Save Details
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

      {/* Shared Datalists */}
      <datalist id="sc-subtitle-list">
        {SUBTITLE_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="sc-type-list">
        {PROJECT_TYPE_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="sc-category-list">
        {CATEGORY_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="sc-scope-list">
        {SCOPE_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="sc-location-list">
        {LOCATION_SUGGESTIONS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="sc-room-labels">
        {QUICK_ROOM_LABELS.map((lbl) => (
          <option key={lbl} value={lbl} />
        ))}
      </datalist>

      {/* Animated Dynamic Project Modal */}
      {modalOpen && (
        <div
          className="admin-proj-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? `Edit ${draft.projectNumber}` : 'Add New Project'}
          onClick={() => !isSaving && setModalOpen(false)}
        >
          <div className="admin-proj-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-proj-modal-header">
              <div>
                <span className="admin-proj-modal-kicker">
                  {draft.id ? 'Edit Portfolio' : 'Create New Portfolio'} · {draft.projectNumber}
                </span>
                <h3>
                  {draft.id
                    ? `Editing ${draft.projectNumber}${draft.projectName && draft.projectName !== draft.projectNumber ? ` — ${draft.projectName}` : ''}`
                    : `Create ${draft.projectNumber}`}
                </h3>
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

              {/* Section 1: Editable Project Details (14 Fields) */}
              <div ref={detailsSectionRef} className="admin-modal-section">
                <div className="admin-modal-section-head">
                  <h4>1. Project Details &amp; Specifications</h4>
                  <span>Route Slug: <code>/projects/{draft.slug || 'project'}</code></span>
                </div>

                <div className="admin-builder-meta admin-builder-meta--details">
                  <div className="admin-builder-field">
                    <label htmlFor="mProjNumber">Project Number *</label>
                    <input
                      id="mProjNumber"
                      type="text"
                      value={draft.projectNumber}
                      onChange={(e) => updateDraftField('projectNumber', e.target.value)}
                      placeholder="e.g. Project 05"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjName">Project Name *</label>
                    <input
                      id="mProjName"
                      type="text"
                      value={draft.projectName}
                      onChange={(e) => updateDraftField('projectName', e.target.value)}
                      placeholder="e.g. The Courtyard Sanctuary"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjTitle">Project Title / Subtitle *</label>
                    <input
                      id="mProjTitle"
                      type="text"
                      value={draft.projectTitle}
                      onChange={(e) => updateDraftField('projectTitle', e.target.value)}
                      placeholder="e.g. Architecture & Interior Design"
                      list="sc-subtitle-list"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjSize">Size (Area) *</label>
                    <input
                      id="mProjSize"
                      type="text"
                      value={draft.size}
                      onChange={(e) => updateDraftField('size', e.target.value)}
                      placeholder="e.g. 6,800 sqft"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjLocation">Location *</label>
                    <input
                      id="mProjLocation"
                      type="text"
                      value={draft.location}
                      onChange={(e) => updateDraftField('location', e.target.value)}
                      placeholder="e.g. Gurgaon, Delhi NCR"
                      list="sc-location-list"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjType">Project Type *</label>
                    <input
                      id="mProjType"
                      type="text"
                      value={draft.projectType}
                      onChange={(e) => updateDraftField('projectType', e.target.value)}
                      placeholder="e.g. Luxury Villa"
                      list="sc-type-list"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjCategory">Category *</label>
                    <input
                      id="mProjCategory"
                      type="text"
                      value={draft.category}
                      onChange={(e) => updateDraftField('category', e.target.value)}
                      placeholder="e.g. Residential"
                      list="sc-category-list"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjScope">Scope *</label>
                    <input
                      id="mProjScope"
                      type="text"
                      value={draft.scope}
                      onChange={(e) => updateDraftField('scope', e.target.value)}
                      placeholder="e.g. Design + Execution"
                      list="sc-scope-list"
                      required
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mProjSlug">Dynamic Page Slug</label>
                    <input
                      id="mProjSlug"
                      type="text"
                      value={draft.slug}
                      onChange={(e) => updateDraftField('slug', e.target.value)}
                      placeholder="project-05-courtyard-villa"
                    />
                  </div>
                </div>

                <div className="admin-builder-field" style={{ marginTop: '0.85rem' }}>
                  <label htmlFor="mProjDesc">Project Description *</label>
                  <textarea
                    id="mProjDesc"
                    rows={3}
                    value={draft.description}
                    onChange={(e) => updateDraftField('description', e.target.value)}
                    placeholder="Write architectural highlights, material palette, climate strategy, and turnkey execution scope..."
                    required
                  />
                </div>

                <div className="admin-modal-seo-grid">
                  <div className="admin-builder-field">
                    <label htmlFor="mSeoTitle">SEO Title</label>
                    <input
                      id="mSeoTitle"
                      type="text"
                      value={draft.seoTitle}
                      onChange={(e) => updateDraftField('seoTitle', e.target.value)}
                      placeholder={`${draft.projectNumber} — ${draft.projectName || draft.projectTitle} | Efive Studio`}
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mMetaDesc">
                      Meta Description ({draft.metaDescription.length}/160)
                    </label>
                    <input
                      id="mMetaDesc"
                      type="text"
                      value={draft.metaDescription}
                      onChange={(e) => updateDraftField('metaDescription', e.target.value)}
                      placeholder="Concise search summary for this architectural portfolio..."
                    />
                  </div>
                  <div className="admin-builder-field">
                    <label htmlFor="mImageAlt">Cover Image Alt Text</label>
                    <input
                      id="mImageAlt"
                      type="text"
                      value={draft.imageAlt}
                      onChange={(e) => updateDraftField('imageAlt', e.target.value)}
                      placeholder="e.g. Modern architectural courtyard villa facade in Gurgaon by Efive Studio"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Project Photo Upload System & Reorderable Gallery */}
              <div ref={photosSectionRef} className="admin-modal-section">
                <div className="admin-modal-section-head">
                  <h4>2. Project Cover Image &amp; Gallery ({draft.images.length})</h4>
                  <span>Supports JPG, JPEG, PNG, WEBP · Drag thumbnails to reorder</span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
                  multiple
                  className="team-file-input"
                  aria-label="Select multiple photos"
                  onChange={(e) => {
                    void addCandidateFiles(e.target.files);
                    e.target.value = '';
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
                  aria-label="Select project folder"
                  onChange={(e) => {
                    void addCandidateFiles(e.target.files);
                    e.target.value = '';
                  }}
                />

                <input
                  ref={replaceInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
                  className="team-file-input"
                  aria-label="Replace selected photo"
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
                  <h3>Drop Multiple Photos, Select Folder, or Paste (Ctrl+V)</h3>
                  <p>
                    Preview thumbnails appear immediately before publishing. Set any photo as{' '}
                    <strong>Main Cover ★</strong>, edit titles/captions/alt text, replace or drag cards to reorder.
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
                        <p>Click any existing photo to add it into {draft.projectNumber}.</p>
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
                          <img
                            src={item.image}
                            alt={item.alt || item.title || `Photo ${idx + 1}`}
                            onError={(e) => {
                              const fb = getShowcasePreviewFallback(item.id);
                              if (fb && e.currentTarget.src !== fb) e.currentTarget.src = fb;
                            }}
                          />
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
                            placeholder="Image Title (e.g. Living Area)"
                            list="sc-room-labels"
                          />
                          <input
                            type="text"
                            value={item.caption || ''}
                            onChange={(e) => handleUpdateGalleryField(item.id, 'caption', e.target.value)}
                            placeholder="Caption (material / lighting detail)"
                          />
                          <input
                            type="text"
                            value={item.alt || ''}
                            onChange={(e) => handleUpdateGalleryField(item.id, 'alt', e.target.value)}
                            placeholder="Image Alt Text (SEO)"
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
              {previewOpen && previewProject && (
                <div className="admin-modal-section admin-modal-preview-panel">
                  <div className="admin-modal-section-head">
                    <h4>Live Website Preview</h4>
                    <div className="admin-preview-tabs">
                      <button
                        type="button"
                        className={previewTab === 'detail' ? 'active' : ''}
                        onClick={() => setPreviewTab('detail')}
                      >
                        Detail Page (/projects/{previewProject.slug})
                      </button>
                      <button
                        type="button"
                        className={previewTab === 'card' ? 'active' : ''}
                        onClick={() => setPreviewTab('card')}
                      >
                        Homepage Showcase Card
                      </button>
                      <button type="button" onClick={() => setPreviewOpen(false)}>
                        Close Preview ✕
                      </button>
                    </div>
                  </div>
                  <div className="admin-modal-preview-frame">
                    {previewTab === 'card' ? (
                      <ProjectShowcase projects={[previewProject]} previewMode />
                    ) : (
                      <ProjectDetailPage previewProject={previewProject} />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Modal Footer: Progress Indicator + 3 Action Buttons */}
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
                  draft.id && (
                    <label className="admin-first-toggle">
                      <input
                        type="checkbox"
                        checked={draft.bringToFirst}
                        onChange={(e) => updateDraftField('bringToFirst', e.target.checked)}
                      />
                      <span>Move to #1 (First on homepage)</span>
                    </label>
                  )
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
                      setFormErrors(['Add at least 1 photo first to preview the project.']);
                      return;
                    }
                    setPreviewOpen((v) => !v);
                  }}
                >
                  <i className="fa fa-eye" /> {previewOpen ? 'Hide Preview' : 'Preview Project'}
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
