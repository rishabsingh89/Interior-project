import { useState, useEffect, useRef } from 'react';
import {
  DEFAULT_TEAM_MEMBERS,
  STUDIO_PILLARS,
  TEAM_STORAGE_KEY,
  processUploadedPortrait,
} from '../data/teamData';

function loadStoredMembers() {
  try {
    const raw = window.localStorage.getItem(TEAM_STORAGE_KEY);
    if (!raw) return DEFAULT_TEAM_MEMBERS;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return DEFAULT_TEAM_MEMBERS;
    return DEFAULT_TEAM_MEMBERS.map((def) => {
      const match = saved.find((s) => s.id === def.id);
      return match ? { ...def, ...match } : def;
    });
  } catch {
    return DEFAULT_TEAM_MEMBERS;
  }
}

export default function AboutUsPage({ onBackHome, onSwitchPage, onStartProject }) {
  const [members, setMembers] = useState(loadStoredMembers);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const fileInputsRef = useRef({});

  useEffect(() => {
    try {
      window.localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(members));
    } catch {
      setUploadError('Storage limit reached — try a smaller photo for one of the profiles.');
    }
  }, [members]);

  const hasCustomizations = members.some((m, idx) => {
    const d = DEFAULT_TEAM_MEMBERS[idx];
    return (
      Boolean(m.photo) ||
      m.name !== d.name ||
      m.role !== d.role ||
      m.department !== d.department ||
      m.bio !== d.bio
    );
  });

  const triggerFilePicker = (memberId) => {
    setUploadError('');
    fileInputsRef.current[memberId]?.click();
  };

  const handleFileChange = async (memberId, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    try {
      const dataUrl = await processUploadedPortrait(file);
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, photo: dataUrl } : m))
      );
    } catch {
      setUploadError('Could not load the selected photo. Please try another file.');
    }
  };

  const handleRemovePhoto = (e, memberId) => {
    e.stopPropagation();
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, photo: '' } : m))
    );
  };

  const startEditing = (member) => {
    setEditingId(member.id);
    setDraft({
      name: member.name,
      role: member.role,
      department: member.department,
      bio: member.bio,
      tagsText: (member.tags || []).join(', '),
    });
  };

  const saveEdit = (memberId) => {
    if (!draft) return;
    const cleanName = draft.name.trim() || 'Team Member';
    const initials = cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'EF';

    const parsedTags = draft.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 3);

    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? {
              ...m,
              name: cleanName,
              initials,
              role: draft.role.trim() || m.role,
              department: draft.department.trim() || m.department,
              bio: draft.bio.trim() || m.bio,
              tags: parsedTags.length > 0 ? parsedTags : m.tags,
            }
          : m
      )
    );
    setEditingId(null);
    setDraft(null);
  };

  const resetAll = () => {
    setMembers(DEFAULT_TEAM_MEMBERS);
    setEditingId(null);
    setDraft(null);
    setUploadError('');
    try {
      window.localStorage.removeItem(TEAM_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="about-page">
      {/* ─── TOP ARCHITECTURAL HERO ("ABOUT US" AT TOP) ─── */}
      <section className="about-page-hero">
        <div className="about-page-hero-bg" />
        <div className="container about-page-hero-inner">
          <div className="calc-top-bar">
            <button type="button" className="calc-back-btn" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Efive Studio
            </button>

            <div className="calc-switcher" role="navigation" aria-label="Quick Studio Pages">
              <button
                type="button"
                className="calc-switch-btn"
                onClick={() => onSwitchPage('construction-calculator')}
              >
                <i className="fa fa-calculator" /> Construction Cost
              </button>
              <button
                type="button"
                className="calc-switch-btn"
                onClick={() => onSwitchPage('vastu-calculator')}
              >
                <i className="fa fa-compass" /> Vastu Cost
              </button>
            </div>
          </div>

          <div className="about-page-hero-grid">
            <div className="about-page-hero-copy">
              <span className="about-page-eyebrow">About Us · Efive Studio</span>
              <h1 className="about-page-title">
                About <em>Us</em>
              </h1>
              <p className="about-page-lead">
                Founded on architectural discipline and modern engineering clarity, <strong>Efive Studio</strong> brings
                together spatial design, 81-Pada Vastu alignment, and transparent digital tools across{' '}
                <strong>Gurgaon, Noida, and Greater Noida</strong>.
              </p>
            </div>

            <div className="about-page-stats-grid" aria-label="Studio Highlights">
              <div className="about-stat-tile">
                <strong>12+</strong>
                <span>Years Practice</span>
              </div>
              <div className="about-stat-tile">
                <strong>140+</strong>
                <span>Delivered Spaces</span>
              </div>
              <div className="about-stat-tile">
                <strong>96%</strong>
                <span>On-Time Handover</span>
              </div>
              <div className="about-stat-tile">
                <strong>NCR</strong>
                <span>Gurgaon · Noida</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4-MEMBER LEADERSHIP & TEAM SHOWCASE ─── */}
      <section className="about-team-section">
        <div className="container">
          <div className="about-team-header">
            <div>
              <span className="section-label">Leadership &amp; Core Team</span>
              <h2 className="section-title">
                The Minds Crafting <em>Every Space</em>
              </h2>
              <p className="section-desc">
                Tap any portrait space to upload a photo directly from your computer or folders, and customize member
                details anytime.
              </p>
            </div>

            {hasCustomizations && (
              <button type="button" className="team-reset-btn" onClick={resetAll}>
                <i className="fa fa-rotate-left" /> Reset All Profiles
              </button>
            )}
          </div>

          {uploadError && (
            <div className="team-alert" role="alert">
              <i className="fa fa-exclamation-circle" />
              <span>{uploadError}</span>
            </div>
          )}

          <div className="team-grid">
            {members.map((member) => {
              const isEditing = editingId === member.id;
              return (
                <article key={member.id} className="team-card">
                  {/* Hidden Native OS File Picker Input */}
                  <input
                    ref={(el) => {
                      fileInputsRef.current[member.id] = el;
                    }}
                    type="file"
                    accept="image/*"
                    className="team-file-input"
                    aria-label={`Upload photo for ${member.name}`}
                    onChange={(e) => handleFileChange(member.id, e)}
                  />

                  {/* Interactive Portrait Slot */}
                  <div
                    role="button"
                    tabIndex={0}
                    className={`team-photo-slot ${member.photo ? 'has-photo' : ''}`}
                    aria-label={member.photo ? `Change photo for ${member.name}` : `Upload photo for ${member.name}`}
                    onClick={() => triggerFilePicker(member.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        triggerFilePicker(member.id);
                      }
                    }}
                  >
                    <span className="team-slot-num">{member.num}</span>

                    {member.photo ? (
                      <>
                        <img src={member.photo} alt={member.name} className="team-photo-img" />
                        <div className="team-photo-scrim" />
                        <div className="team-photo-hover-bar">
                          <span className="team-upload-pill">
                            <i className="fa fa-camera" /> Change Photo
                          </span>
                          <button
                            type="button"
                            className="team-remove-photo-btn"
                            aria-label={`Remove photo for ${member.name}`}
                            onClick={(e) => handleRemovePhoto(e, member.id)}
                          >
                            <i className="fa fa-trash-alt" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="team-photo-empty">
                        <div className="team-avatar-crest">
                          <span>{member.initials}</span>
                        </div>
                        <span className="team-upload-pill">
                          <i className="fa fa-cloud-upload-alt" /> Upload Photo
                        </span>
                        <small>Click to browse Desktop / Folders</small>
                      </div>
                    )}
                  </div>

                  {/* Card Details or Inline Editor */}
                  <div className="team-card-body">
                    {!isEditing ? (
                      <>
                        <span className="team-dept">{member.department}</span>
                        <div className="team-name-row">
                          <h3>{member.name}</h3>
                          {member.isPlaceholder && (
                            <span className="team-editable-tag">Editable</span>
                          )}
                        </div>
                        <p className="team-role">{member.role}</p>
                        <p className="team-bio">{member.bio}</p>

                        {member.email && (
                          <a href={`mailto:${member.email}`} className="team-email-link">
                            <i className="fa fa-envelope" /> {member.email}
                          </a>
                        )}

                        <div className="team-tags">
                          {(member.tags || []).map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>

                        <div className="team-card-actions">
                          <button
                            type="button"
                            className="team-action-btn team-action-btn--upload"
                            onClick={() => triggerFilePicker(member.id)}
                          >
                            <i className="fa fa-image" /> {member.photo ? 'Change Photo' : 'Upload Photo'}
                          </button>
                          <button
                            type="button"
                            className="team-action-btn"
                            onClick={() => startEditing(member)}
                          >
                            <i className="fa fa-pen" /> Edit Details
                          </button>
                        </div>
                      </>
                    ) : (
                      <form
                        className="team-edit-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveEdit(member.id);
                        }}
                      >
                        <div className="team-edit-field">
                          <label>Full Name</label>
                          <input
                            type="text"
                            value={draft.name}
                            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="team-edit-field">
                          <label>Role / Title</label>
                          <input
                            type="text"
                            value={draft.role}
                            onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="team-edit-field">
                          <label>Department</label>
                          <input
                            type="text"
                            value={draft.department}
                            onChange={(e) => setDraft((d) => ({ ...d, department: e.target.value }))}
                          />
                        </div>
                        <div className="team-edit-field">
                          <label>Description</label>
                          <textarea
                            rows="3"
                            value={draft.bio}
                            onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
                            required
                          />
                        </div>
                        <div className="team-edit-field">
                          <label>Specialties (comma-separated)</label>
                          <input
                            type="text"
                            value={draft.tagsText}
                            onChange={(e) => setDraft((d) => ({ ...d, tagsText: e.target.value }))}
                          />
                        </div>
                        <div className="team-edit-btns">
                          <button type="submit" className="team-save-btn">
                            <i className="fa fa-check" /> Save
                          </button>
                          <button
                            type="button"
                            className="team-cancel-btn"
                            onClick={() => {
                              setEditingId(null);
                              setDraft(null);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── STUDIO PHILOSOPHY & CONSULTATION BANNER ─── */}
      <section className="about-pillars-section">
        <div className="container">
          <div className="about-pillars-grid">
            {STUDIO_PILLARS.map((pillar) => (
              <div key={pillar.num} className="about-pillar-card">
                <div className="about-pillar-top">
                  <span>{pillar.num}</span>
                  <i className={`fa ${pillar.icon}`} />
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.desc}</p>
              </div>
            ))}
          </div>

          <div className="about-cta-banner">
            <div>
              <span className="section-label light">Gurgaon · Noida · Greater Noida</span>
              <h3>Ready to Build With Efive Studio?</h3>
              <p>Connect directly with Abhimanyu and our studio team to review your floor plan or project vision.</p>
            </div>
            <button type="button" className="btn btn-gold" onClick={onStartProject}>
              Start Your Project <i className="fa fa-arrow-right" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
