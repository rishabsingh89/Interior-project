import { useState, useEffect, useRef, useCallback } from 'react';
import {
  deduplicateProjects,
  getStoredAdminPassword,
  readImageFileExact,
  uploadProjectFile,
} from '../data/latestProjectsStore';
import {
  QUICK_ROOM_LABELS,
  deriveRoomLabel,
  extractImagesFromClipboardData,
  readImagesFromNavigatorClipboard,
} from '../data/showcaseProjectsStore';
import ProjectShowcase from './ProjectShowcase';

const SUBTITLE_SUGGESTIONS = [
  'Architecture & Interior Design',
  'Louvered Timber Residence',
  'Interior Design',
  'Complete Turnkey Villa',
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

function getNextProjectCode(list = []) {
  let maxNum = Array.isArray(list) ? list.length : 0;
  for (const proj of list || []) {
    const match = String(proj?.code || '').match(/(\d+)/);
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
    const maxW = 1200;
    const maxH = 1440;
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
      canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.85)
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

export default function ShowcaseProjectBuilder({
  showcaseProjects = [],
  existingLibrary = [],
  passwordFallback = '',
  onSaveShowcaseProjects,
  onViewShowcaseSection,
  onAuthError,
}) {
  const nextDefaultCode = getNextProjectCode(showcaseProjects);

  const [editingId, setEditingId] = useState(null);
  const [projectCode, setProjectCode] = useState(nextDefaultCode);
  const [projectSubtitle, setProjectSubtitle] = useState('Architecture & Interior Design');
  const [projectLocation, setProjectLocation] = useState('Gurgaon, Delhi NCR');
  const [projectSize, setProjectSize] = useState('');
  const [projectType, setProjectType] = useState('Villa');
  const [projectCategory, setProjectCategory] = useState('Residential');
  const [projectScope, setProjectScope] = useState('Design + Execution');
  const [bringEditToFirst, setBringEditToFirst] = useState(true);
  const [draftImages, setDraftImages] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Inline quick-edit state for any published project card
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDraft, setInlineDraft] = useState({
    code: '',
    subtitle: '',
    location: '',
    size: '',
    projectType: '',
    category: '',
    scope: '',
  });
  const [isSavingInline, setIsSavingInline] = useState(false);

  const fileInputRef = useRef(null);
  const rawFileMapRef = useRef(new Map());

  useEffect(() => {
    if (!editingId && draftImages.length === 0) {
      setProjectCode(getNextProjectCode(showcaseProjects));
    }
  }, [showcaseProjects, editingId, draftImages.length]);

  const addCandidateFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || []).filter((f) => f.type?.startsWith('image/'));
      if (files.length === 0) {
        setStatusMessage('Please select or paste valid image files (JPG, PNG, WebP).');
        return;
      }

      setStatusMessage(`Optimizing & preparing ${files.length} image(s)...`);
      try {
        const candidates = [];
        for (let i = 0; i < files.length; i += 1) {
          const optimizedFile = await optimizeUploadImage(files[i]);
          const dataUrl = await readImageFileExact(optimizedFile);
          const id = `sc-img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
          rawFileMapRef.current.set(id, optimizedFile);
          candidates.push({
            id,
            image: dataUrl,
            label: deriveRoomLabel(files[i].name, draftImages.length + i),
          });
        }

        const merged = [...draftImages, ...candidates];
        const { uniqueProjects } = await deduplicateProjects(merged);
        const existingIds = new Set(draftImages.map((img) => img.id));
        const keptNew = uniqueProjects.filter((img) => !existingIds.has(img.id));
        const nextDraft = [
          ...draftImages,
          ...keptNew.map((img) => ({
            id: img.id,
            image: img.image,
            label:
              candidates.find((c) => c.id === img.id)?.label ||
              `View ${String(draftImages.length + 1).padStart(2, '0')}`,
          })),
        ];

        setDraftImages(nextDraft);
        setStatusMessage(
          keptNew.length > 0
            ? `Added ${keptNew.length} photo(s) to draft. Photo #1 is the first cover — click "Make Big Hero ★" on any photo to change it.`
            : 'All pasted/selected photos are already in this project.'
        );
      } catch {
        setStatusMessage('Could not read one or more image files. Please try again.');
      }
    },
    [draftImages]
  );

  useEffect(() => {
    const onGlobalPaste = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const files = extractImagesFromClipboardData(e.clipboardData);
      if (files.length > 0) {
        e.preventDefault();
        addCandidateFiles(files);
      }
    };
    window.addEventListener('paste', onGlobalPaste);
    return () => window.removeEventListener('paste', onGlobalPaste);
  }, [addCandidateFiles]);

  const handlePasteButton = async () => {
    try {
      const files = await readImagesFromNavigatorClipboard();
      if (files.length === 0) {
        setStatusMessage(
          'Clipboard has no direct bitmap image. If you copied files in a Windows folder (Ctrl+C), click inside the drop box below and press Ctrl+V.'
        );
        return;
      }
      await addCandidateFiles(files);
    } catch {
      setStatusMessage('Click inside the upload box below and press Ctrl+V to paste copied photos directly.');
    }
  };

  const handleAddFromLibrary = (libItem) => {
    if (!libItem?.image) return;
    if (draftImages.some((d) => d.image === libItem.image)) {
      setStatusMessage('This photo is already added to the current project draft.');
      return;
    }
    const id = `sc-lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setDraftImages((prev) => [
      ...prev,
      {
        id,
        image: libItem.image,
        label: prev.length === 0 ? 'Main View' : libItem.title || `View ${String(prev.length + 1).padStart(2, '0')}`,
      },
    ]);
  };

  const handleMakeHero = (index) => {
    if (index <= 0 || index >= draftImages.length) return;
    setDraftImages((prev) => {
      const copy = [...prev];
      const [picked] = copy.splice(index, 1);
      return [picked, ...copy];
    });
  };

  const handleMoveDraft = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= draftImages.length) return;
    setDraftImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleLabelChange = (id, label) => {
    setDraftImages((prev) => prev.map((item) => (item.id === id ? { ...item, label } : item)));
  };

  const handleRemoveDraft = (id) => {
    rawFileMapRef.current.delete(id);
    setDraftImages((prev) => prev.filter((item) => item.id !== id));
  };

  const resetForm = (nextList) => {
    setEditingId(null);
    setBringEditToFirst(true);
    setProjectCode(getNextProjectCode(nextList));
    setProjectSubtitle('Architecture & Interior Design');
    setProjectLocation('Gurgaon, Delhi NCR');
    setProjectSize('');
    setProjectType('Villa');
    setProjectCategory('Residential');
    setProjectScope('Design + Execution');
    setDraftImages([]);
    rawFileMapRef.current.clear();
  };

  const handlePublishProject = async (e) => {
    e.preventDefault();
    if (draftImages.length === 0) {
      setStatusMessage('Please add or paste at least 1 photo for this project before publishing.');
      return;
    }

    const activePassword = getStoredAdminPassword() || passwordFallback;
    setIsSaving(true);
    try {
      const uploadedImages = [];
      for (let i = 0; i < draftImages.length; i += 1) {
        const entry = draftImages[i];
        let imageUrl = entry.image;
        if (imageUrl.startsWith('data:')) {
          const rawFile = rawFileMapRef.current.get(entry.id);
          setStatusMessage(`Uploading photo ${i + 1} of ${draftImages.length} to Vercel Cloud...`);
          imageUrl = await uploadProjectFile({
            fileOrDataUrl: rawFile || imageUrl,
            id: entry.id,
            password: activePassword,
            fileName: rawFile?.name || `${entry.label || entry.id}.webp`,
          });
        }
        uploadedImages.push({
          id: entry.id,
          image: imageUrl,
          label: String(entry.label || '').trim(),
        });
      }

      const projectPayload = {
        id: editingId || `sc-proj-${Date.now()}`,
        code: String(projectCode || nextDefaultCode).trim(),
        subtitle: String(projectSubtitle || 'Interior Design').trim(),
        location: String(projectLocation || '').trim(),
        size: String(projectSize || '').trim(),
        projectType: String(projectType || '').trim(),
        category: String(projectCategory || '').trim(),
        scope: String(projectScope || '').trim(),
        images: uploadedImages,
      };

      let nextList;
      if (editingId) {
        const others = showcaseProjects.filter((p) => p.id !== editingId);
        nextList = bringEditToFirst
          ? [projectPayload, ...others]
          : showcaseProjects.map((p) => (p.id === editingId ? projectPayload : p));
      } else {
        // Always insert newly added projects at Position #1, shifting earlier ones back
        nextList = [projectPayload, ...showcaseProjects];
      }

      setStatusMessage('Publishing project portfolio to live website...');
      const saveResult = await onSaveShowcaseProjects(nextList, activePassword);
      if (saveResult?.savedLocalOnly) {
        setStatusMessage(
          `${projectPayload.code} updated on this browser! Note: to sync admin edits across all visitors on www.efivestudio.in, add BLOB_READ_WRITE_TOKEN in Vercel project "efive-studio-interior".`
        );
      } else {
        setStatusMessage(
          editingId
            ? `Updated "${projectPayload.code}" details & gallery live.`
            : `${projectPayload.code} is now live at Position #1 (shown first on website). Earlier projects shifted back automatically.`
        );
      }
      resetForm(nextList);
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setStatusMessage(err?.message || 'Failed to publish project. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditSaved = (project) => {
    setInlineEditId(null);
    setEditingId(project.id);
    setBringEditToFirst(false);
    setProjectCode(project.code || 'Project');
    setProjectSubtitle(project.subtitle || 'Interior Design');
    setProjectLocation(project.location || '');
    setProjectSize(project.size || '');
    setProjectType(project.projectType || '');
    setProjectCategory(project.category || '');
    setProjectScope(project.scope || '');
    setDraftImages((project.images || []).map((img) => ({ ...img })));
    rawFileMapRef.current.clear();
    setStatusMessage(`Loaded "${project.code}" into editor. Update Project Details, edit labels, or swap photos.`);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const startInlineEdit = (project) => {
    setInlineEditId(project.id);
    setInlineDraft({
      code: project.code || '',
      subtitle: project.subtitle || '',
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
      const nextList = showcaseProjects.map((proj) =>
        proj.id === projectId
          ? {
              ...proj,
              code: String(inlineDraft.code || proj.code).trim(),
              subtitle: String(inlineDraft.subtitle || '').trim(),
              location: String(inlineDraft.location || '').trim(),
              size: String(inlineDraft.size || '').trim(),
              projectType: String(inlineDraft.projectType || '').trim(),
              category: String(inlineDraft.category || '').trim(),
              scope: String(inlineDraft.scope || '').trim(),
            }
          : proj
      );
      const saveResult = await onSaveShowcaseProjects(nextList, getStoredAdminPassword() || passwordFallback);
      setInlineEditId(null);
      setStatusMessage(
        saveResult?.savedLocalOnly
          ? `Saved Project Details for "${inlineDraft.code || 'Project'}" on this browser! Add BLOB_READ_WRITE_TOKEN to Vercel "efive-studio-interior" to publish across all devices.`
          : `Saved Project Details for "${inlineDraft.code || 'Project'}".`
      );
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setStatusMessage(err?.message || 'Could not update project details.');
      }
    } finally {
      setIsSavingInline(false);
    }
  };

  const handleMakeFirstSaved = async (index) => {
    if (index <= 0 || index >= showcaseProjects.length) return;
    const copy = [...showcaseProjects];
    const [picked] = copy.splice(index, 1);
    const reordered = [picked, ...copy];
    try {
      await onSaveShowcaseProjects(reordered, getStoredAdminPassword() || passwordFallback);
      setStatusMessage(`Moved "${picked.code}" to Position #1 — it now appears first on the live website.`);
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setStatusMessage(err?.message || 'Could not move project to #1.');
      }
    }
  };

  const handleReorderSaved = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= showcaseProjects.length) return;
    const copy = [...showcaseProjects];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    try {
      await onSaveShowcaseProjects(copy, getStoredAdminPassword() || passwordFallback);
      setStatusMessage('Updated project display order live.');
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setStatusMessage(err?.message || 'Could not reorder projects.');
      }
    }
  };

  const handleDeleteSaved = async (id, code) => {
    const next = showcaseProjects.filter((p) => p.id !== id);
    try {
      await onSaveShowcaseProjects(next, getStoredAdminPassword() || passwordFallback);
      if (editingId === id) {
        resetForm(next);
      }
      if (inlineEditId === id) {
        setInlineEditId(null);
      }
      setStatusMessage(`Removed "${code}" from Our Latest Project.`);
    } catch (err) {
      if (err?.message === 'ADMIN_UNAUTHORIZED') {
        onAuthError();
      } else {
        setStatusMessage(err?.message || 'Could not remove project.');
      }
    }
  };

  const previewProject =
    draftImages.length > 0
      ? {
          id: editingId || 'preview',
          code: projectCode || nextDefaultCode,
          subtitle: projectSubtitle || 'Interior Design',
          location: projectLocation || 'Delhi NCR',
          size: projectSize || 'On Request',
          projectType: projectType || 'Architecture & Interior',
          category: projectCategory || 'Residential',
          scope: projectScope || projectSubtitle || 'Design + Execution',
          images: draftImages,
        }
      : null;

  return (
    <div>
      <form className="admin-upload-panel" onSubmit={handlePublishProject}>
        <div className="admin-builder-meta admin-builder-meta--details">
          <div className="admin-builder-field">
            <label htmlFor="scProjectCode">Project Title</label>
            <input
              id="scProjectCode"
              type="text"
              value={projectCode}
              onChange={(e) => setProjectCode(e.target.value)}
              placeholder="e.g. Orchard House / Project 01"
              required
            />
          </div>
          <div className="admin-builder-field">
            <label htmlFor="scProjectSubtitle">Subtitle / Highlights</label>
            <input
              id="scProjectSubtitle"
              type="text"
              value={projectSubtitle}
              onChange={(e) => setProjectSubtitle(e.target.value)}
              placeholder="Architecture & Interior Design"
              list="sc-subtitle-list"
            />
          </div>
          <div className="admin-builder-field">
            <label htmlFor="scProjectSize">Size (Sq Ft)</label>
            <input
              id="scProjectSize"
              type="text"
              value={projectSize}
              onChange={(e) => setProjectSize(e.target.value)}
              placeholder="e.g. 10000 sqft"
            />
          </div>
          <div className="admin-builder-field">
            <label htmlFor="scProjectLocation">Location</label>
            <input
              id="scProjectLocation"
              type="text"
              value={projectLocation}
              onChange={(e) => setProjectLocation(e.target.value)}
              placeholder="e.g. Gurgaon, Delhi NCR"
              list="sc-location-list"
            />
          </div>
          <div className="admin-builder-field">
            <label htmlFor="scProjectType">Project Type</label>
            <input
              id="scProjectType"
              type="text"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              placeholder="e.g. Bungalow / Villa"
              list="sc-type-list"
            />
          </div>
          <div className="admin-builder-field">
            <label htmlFor="scProjectCategory">Category</label>
            <input
              id="scProjectCategory"
              type="text"
              value={projectCategory}
              onChange={(e) => setProjectCategory(e.target.value)}
              placeholder="e.g. Residential"
              list="sc-category-list"
            />
          </div>
          <div className="admin-builder-field">
            <label htmlFor="scProjectScope">Scope</label>
            <input
              id="scProjectScope"
              type="text"
              value={projectScope}
              onChange={(e) => setProjectScope(e.target.value)}
              placeholder="e.g. Design + Execution"
              list="sc-scope-list"
            />
          </div>
        </div>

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

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="team-file-input"
          aria-label="Upload photos for this project"
          onChange={(e) => {
            addCandidateFiles(e.target.files);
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
              addCandidateFiles(files);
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
            addCandidateFiles(e.dataTransfer.files);
          }}
        >
          <div className="admin-dropzone-icon">
            <i className={`fa ${isSaving ? 'fa-spinner fa-spin' : 'fa-layer-group'}`} />
          </div>
          <h3>
            {isSaving
              ? 'Uploading Project & Publishing Live...'
              : `Paste (Ctrl+V), Drop, or Browse All Photos for ${projectCode || 'This Project'}`}
          </h3>
          <p>
            Select all images together from your Project folder (Ctrl+C &amp; Ctrl+V). Every newly published project
            automatically goes to <strong>Position #1 (first on the website)</strong> and shifts earlier projects back.
          </p>
          <div className="admin-dropzone-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="admin-browse-pill"
              onClick={() => fileInputRef.current?.click()}
            >
              <i className="fa fa-folder-open" /> Select Project Photos
            </button>
            <button type="button" className="admin-paste-btn" onClick={handlePasteButton}>
              <i className="fa fa-paste" /> Paste Copied Photos (Ctrl+V)
            </button>
            {existingLibrary.length > 0 && (
              <button
                type="button"
                className="admin-paste-btn"
                onClick={() => setShowLibraryPicker((s) => !s)}
              >
                <i className="fa fa-images" />{' '}
                {showLibraryPicker ? 'Hide Existing Library' : `Pick from Existing (${existingLibrary.length})`}
              </button>
            )}
          </div>
        </div>

        {showLibraryPicker && existingLibrary.length > 0 && (
          <div className="admin-draft-section">
            <div className="admin-draft-header">
              <div>
                <h4>Pick from Already Uploaded Studio Photos</h4>
                <p>Click any photo below to add it directly into {projectCode || 'this project'}.</p>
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

        {draftImages.length > 0 && (
          <div className="admin-draft-section">
            <div className="admin-draft-header">
              <div>
                <h4>
                  Selected Photos ({draftImages.length}) · Image #1 = Default Hero Image
                </h4>
                <p>
                  Click <strong>Make Big Hero ★</strong> on whichever image should appear first. Edit optional room
                  labels (Living Area, Bedroom, Kitchen...) below each thumbnail.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {editingId && (
                  <>
                    <label className="admin-first-toggle">
                      <input
                        type="checkbox"
                        checked={bringEditToFirst}
                        onChange={(e) => setBringEditToFirst(e.target.checked)}
                      />
                      <span>Move to #1 (First on site)</span>
                    </label>
                    <button
                      type="button"
                      className="admin-tool-btn"
                      onClick={() => resetForm(showcaseProjects)}
                    >
                      Cancel Edit
                    </button>
                  </>
                )}
                <button type="submit" className="btn btn-gold" disabled={isSaving}>
                  <i className={`fa ${isSaving ? 'fa-spinner fa-spin' : 'fa-cloud-upload-alt'}`} />{' '}
                  {editingId ? `Update ${projectCode}` : `Publish ${projectCode} at #1 Live`}
                </button>
              </div>
            </div>

            <datalist id="sc-room-labels">
              {QUICK_ROOM_LABELS.map((lbl) => (
                <option key={lbl} value={lbl} />
              ))}
            </datalist>

            <div className="admin-draft-grid">
              {draftImages.map((item, idx) => (
                <div key={item.id} className={`admin-draft-card ${idx === 0 ? 'is-hero' : ''}`}>
                  <div className="admin-draft-media">
                    <img src={item.image} alt={item.label || `Photo ${idx + 1}`} />
                    {idx === 0 ? (
                      <span className="admin-draft-hero-badge">★ Main Cover #1</span>
                    ) : (
                      <span className="admin-draft-sub-badge">Thumb #{String(idx + 1).padStart(2, '0')}</span>
                    )}
                  </div>
                  <div className="admin-draft-body">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => handleLabelChange(item.id, e.target.value)}
                      placeholder="Label (e.g. Living Area)"
                      list="sc-room-labels"
                    />
                    <div className="admin-draft-controls">
                      {idx > 0 ? (
                        <button type="button" onClick={() => handleMakeHero(idx)} title="Set as main first image">
                          Make Hero ★
                        </button>
                      ) : (
                        <button type="button" disabled>
                          Hero #1
                        </button>
                      )}
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveDraft(idx, -1)}
                          title="Move Left"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={idx === draftImages.length - 1}
                          onClick={() => handleMoveDraft(idx, 1)}
                          title="Move Right"
                        >
                          →
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => handleRemoveDraft(item.id)}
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

            {previewProject && (
              <div style={{ marginTop: '1.5rem' }}>
                <strong style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.88rem' }}>
                  Live Website Layout Preview (Manual Left/Right arrows &amp; thumbnail navigation):
                </strong>
                <ProjectShowcase projects={[previewProject]} previewMode />
              </div>
            )}
          </div>
        )}

        {statusMessage && (
          <div className="admin-status-banner">
            <i className="fa fa-check-circle" />
            <span>{statusMessage}</span>
            <button type="button" onClick={onViewShowcaseSection}>
              View on Live Site →
            </button>
          </div>
        )}
      </form>

      <div className="admin-gallery-header" style={{ marginTop: '2rem' }}>
        <div>
          <h2>
            Published Project Portfolios <span>({showcaseProjects.length})</span>
          </h2>
          <p>
            Every project displays its photo gallery on the left and editable <strong>Project Details</strong> (Size,
            Project Type, Category, Scope) on the right. Use <strong>Edit Details</strong> below any project or{' '}
            <strong>Edit Project</strong> to update images too.
          </p>
        </div>
      </div>

      {showcaseProjects.length === 0 ? (
        <div className="lp-empty-state">
          <i className="fa fa-layer-group" />
          <h3>No Showcase Projects Published Yet</h3>
          <p>Paste or select photos in the builder above to publish Project 01.</p>
        </div>
      ) : (
        <div className="admin-saved-projects-list">
          {showcaseProjects.map((proj, idx) => {
            const isInlineEditing = inlineEditId === proj.id;
            return (
              <div key={proj.id} className="admin-saved-project-card">
                <div className="admin-saved-project-top">
                  <div>
                    <span className={`admin-pos-badge ${idx === 0 ? 'is-first' : ''}`}>
                      {idx === 0 ? '#1 · Shown First on Website' : `#${idx + 1} in Queue`}
                    </span>
                    <strong>{proj.code}</strong>
                    <span>
                      {proj.subtitle} · {proj.images?.length || 0} photos
                    </span>
                  </div>
                  <div className="admin-draft-controls">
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
                    <button type="button" onClick={() => handleEditSaved(proj)}>
                      <i className="fa fa-edit" /> Edit Photos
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
                      disabled={idx === 0}
                      onClick={() => handleReorderSaved(idx, -1)}
                      title="Move Up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === showcaseProjects.length - 1}
                      onClick={() => handleReorderSaved(idx, 1)}
                      title="Move Down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => handleDeleteSaved(proj.id, proj.code)}
                      title="Delete project"
                    >
                      <i className="fa fa-trash-alt" />
                    </button>
                  </div>
                </div>

                {/* Project Images Row with Caption under every image */}
                <div className="admin-saved-project-thumbs">
                  {(proj.images || []).map((img, iIdx) => (
                    <div key={img.id || img.image} className="admin-saved-thumb-item">
                      <img src={img.image} alt={img.label || proj.code} />
                      <span>{img.label || `View ${iIdx + 1}`}</span>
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
                        <label>Title</label>
                        <input
                          type="text"
                          value={inlineDraft.code}
                          onChange={(e) => setInlineDraft((d) => ({ ...d, code: e.target.value }))}
                          required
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
    </div>
  );
}
