import { useState, useEffect, useRef } from 'react';
import {
  CORE_SPECIALIZATIONS,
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

function renderAboutIcon(key) {
  switch (key) {
    case '01':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-6h6v6" />
          <path d="M9 10h6" />
        </svg>
      );
    case '02':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" />
          <path d="M2 13a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-4Z" />
          <path d="M6 18v2" />
          <path d="M18 18v2" />
        </svg>
      );
    case '03':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 10h11" />
          <path d="M14 3v18" />
          <path d="M9 10v11" />
        </svg>
      );
    case '04':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6 15.5 8.5" />
        </svg>
      );
    case 'vision':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'pillar-01':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2L2 7l10 5 10-5-10-5Z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      );
    case 'pillar-02':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3v3" />
          <path d="M12 18v3" />
          <path d="M3 12h3" />
          <path d="M18 12h3" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'pillar-03':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z" />
        </svg>
      );
    default:
      return null;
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
      m.photo !== d.photo ||
      m.name !== d.name ||
      m.role !== d.role ||
      m.department !== d.department ||
      m.bio !== d.bio ||
      (m.vision || '') !== (d.vision || '')
    );
  });

  const founderMember = members.find((m) => m.id === 'abhimanyu') || members[0];
  const coreTeamMembers = members.filter((m) => m.id !== 'abhimanyu');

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
      vision: member.vision || '',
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
      .slice(0, 4);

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
              vision: typeof draft.vision === 'string' ? draft.vision.trim() : m.vision,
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
            {/* LEFT EQUAL PANEL: ABOUT EFIVE STUDIO & PRACTICE STORY */}
            <div className="about-hero-card about-hero-card--story">
              <div className="about-hero-head">
                <span className="about-page-eyebrow">About Us · EFive Studio</span>
                <h1 className="about-page-title">
                  About <em>EFive Studio</em>
                </h1>
                <p className="about-hero-tagline">Designing Spaces. Inspiring Lifestyles.</p>
              </div>

              <div className="about-hero-paragraphs">
                <p>
                  <strong>EFive Studio</strong> is a multidisciplinary architecture and interior design practice
                  delivering innovative, functional, and aesthetically refined spaces across{' '}
                  <strong>India and international markets</strong>.
                </p>
                <p>
                  We specialize in <strong>architectural design</strong>, <strong>interior design</strong>,{' '}
                  <strong>space planning</strong>, and <strong>Vastu consultancy</strong>. Our approach blends
                  originality, contemporary design principles, and technical expertise to transform ideas into
                  meaningful spaces.
                </p>
                <p>
                  We believe great design is never only about visual beauty — it is about enhancing lifestyles,
                  maximizing functionality, and creating lasting experiences that endure for generations.
                </p>
              </div>
            </div>

            {/* RIGHT EQUAL PANEL: OUR VISION & INDIA / GLOBAL CREDENTIALS */}
            <div className="about-hero-card about-hero-card--vision">
              <div className="about-vision-block">
                <span className="about-vision-label">
                  {renderAboutIcon('vision')} Our Vision
                </span>
                <blockquote className="about-vision-quote">
                  “To redefine modern spaces through innovation, creativity, and design excellence.”
                </blockquote>
                <p className="about-vision-sub">
                  Every commission—from private luxury residences to global commercial environments—balances human
                  comfort, spatial clarity, and timeless craft.
                </p>

                <div className="about-focus-pills" aria-label="Design Values">
                  <span className="about-focus-pill about-focus-pill--gold">Enhancing Lifestyles</span>
                  <span className="about-focus-pill about-focus-pill--emerald">Maximizing Functionality</span>
                  <span className="about-focus-pill about-focus-pill--sky">Lasting Experiences</span>
                </div>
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
                  <strong>India &amp; Global</strong>
                  <span>International Markets</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── MULTIDISCIPLINARY SPECIALIZATIONS GRID ─── */}
      <section className="about-disciplines-section" aria-labelledby="about-disciplines-heading">
        <div className="container">
          <div className="about-disciplines-header">
            <span className="about-page-eyebrow">What We Specialize In</span>
            <h2 id="about-disciplines-heading" className="about-section-heading">
              Four Disciplines, <em>One Seamless Practice</em>
            </h2>
            <p className="about-section-sub">
              Combining creative vision, modern design principles, and technical precision from initial spatial layout
              to turnkey handover.
            </p>
          </div>

          <div className="about-disciplines-grid">
            {CORE_SPECIALIZATIONS.map((item) => (
              <article
                key={item.num}
                className={`about-discipline-card about-discipline-card--${item.accent}`}
              >
                <div className="about-discipline-top">
                  <span className="about-discipline-num">{item.num}</span>
                  <span className="about-discipline-icon">
                    {renderAboutIcon(item.num)}
                  </span>
                </div>
                <span className="about-discipline-kicker">{item.subtitle}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FOUNDER SPOTLIGHT & LEADERSHIP TEAM ─── */}
      <section className="about-team-section">
        <div className="container">
          <div className="about-team-header">
            <div>
              <span className="about-page-eyebrow">Founder &amp; Leadership</span>
              <h2 className="about-section-heading">
                The Minds Behind EFive Studio. <em>Founder &amp; Architect.</em>
              </h2>
              <p className="about-section-sub">
                Led by our Founder and Principal Architect with a multidisciplinary studio team delivering architecture,
                interiors, and Vastu excellence across India and international markets.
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

          {/* ── 01 FOUNDER & ARCHITECT HORIZONTAL SPOTLIGHT (DETAILS LEFT · IMAGE RIGHT) ── */}
          {founderMember && (
            <article className="founder-spotlight-card">
              <input
                ref={(el) => {
                  fileInputsRef.current[founderMember.id] = el;
                }}
                type="file"
                accept="image/*"
                className="team-file-input"
                aria-label={`Upload photo for ${founderMember.name}`}
                onChange={(e) => handleFileChange(founderMember.id, e)}
              />

              {/* LEFT COLUMN: FOUNDER DETAILS */}
              <div className="founder-left-col">
                {editingId !== founderMember.id ? (
                  <>
                    <div className="founder-header-block">
                      <span className="founder-role-eyebrow">
                        {founderMember.num} · {founderMember.role}
                      </span>
                      <h3 className="founder-name">{founderMember.name}</h3>
                      <p className="founder-ventures">
                        Founder of <strong>EFive Studio</strong> &amp;{' '}
                        <a
                          href={founderMember.storeUrl || 'https://www.efive.store/'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="founder-inline-link"
                        >
                          EFive.Store ↗
                        </a>
                      </p>
                    </div>

                    <div className="founder-bio-paragraphs">
                      {founderMember.bio
                        .split(/\n\s*\n/)
                        .filter(Boolean)
                        .map((paragraph, pIdx) => (
                          <p key={pIdx}>{paragraph}</p>
                        ))}
                    </div>

                    {founderMember.vision && (
                      <blockquote className="founder-vision-quote">
                        “{founderMember.vision}”
                      </blockquote>
                    )}

                    <div className="team-tags founder-tags">
                      {(founderMember.tags || []).map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>

                    <div className="founder-footer-row">
                      <div className="founder-connect-links">
                        {founderMember.email && (
                          <a href={`mailto:${founderMember.email}`} className="founder-meta-link">
                            <i className="fa fa-envelope" /> {founderMember.email}
                          </a>
                        )}
                        {founderMember.linkedin && (
                          <a
                            href={founderMember.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="founder-meta-link"
                          >
                            <i className="fab fa-linkedin-in" /> LinkedIn
                          </a>
                        )}
                      </div>

                      <div className="founder-action-btns">
                        <button
                          type="button"
                          className="team-action-btn team-action-btn--upload"
                          onClick={() => triggerFilePicker(founderMember.id)}
                        >
                          <i className="fa fa-image" /> {founderMember.photo ? 'Change Photo' : 'Upload Photo'}
                        </button>
                        <button
                          type="button"
                          className="team-action-btn"
                          onClick={() => startEditing(founderMember)}
                        >
                          <i className="fa fa-pen" /> Edit Details
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <form
                    className="team-edit-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveEdit(founderMember.id);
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
                      <label>Biography (separate paragraphs with blank line)</label>
                      <textarea
                        rows="6"
                        value={draft.bio}
                        onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="team-edit-field">
                      <label>Vision Statement</label>
                      <textarea
                        rows="2"
                        value={draft.vision || ''}
                        onChange={(e) => setDraft((d) => ({ ...d, vision: e.target.value }))}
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

              {/* RIGHT COLUMN: FOUNDER PORTRAIT */}
              <div className="founder-right-col">
                <div
                  role="button"
                  tabIndex={0}
                  className="founder-portrait-stage"
                  aria-label={
                    founderMember.photo
                      ? `Change photo for ${founderMember.name}`
                      : `Upload photo for ${founderMember.name}`
                  }
                  onClick={() => triggerFilePicker(founderMember.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerFilePicker(founderMember.id);
                    }
                  }}
                >
                  <div className="founder-portrait-ring">
                    {founderMember.photo ? (
                      <img
                        src={founderMember.photo}
                        alt={`${founderMember.name} — ${founderMember.role}`}
                        className="founder-portrait-img"
                      />
                    ) : (
                      <div className="founder-portrait-empty">
                        <span>{founderMember.initials}</span>
                        <small>Click to Upload Founder Photo</small>
                      </div>
                    )}
                  </div>

                  <div className="founder-portrait-caption">
                    <strong>{founderMember.name}</strong>
                    <span>Founder · EFive Studio &amp; EFive.Store</span>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* ── CORE LEADERSHIP & STUDIO TEAM GRID ── */}
          <div className="team-subgrid-head">
            <span>Core Studio Team</span>
          </div>

          <div className="team-grid team-grid--trio">
            {coreTeamMembers.map((member) => {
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
                  <div className="about-pillar-icon-wrap">{renderAboutIcon(`pillar-${pillar.num}`)}</div>
                </div>
                <h3>{pillar.title}</h3>
                <p>{pillar.desc}</p>
              </div>
            ))}
          </div>

          <div className="about-cta-banner">
            <div>
              <span className="about-page-eyebrow">India &amp; International Markets</span>
              <h3>Ready to Transform Your Space With EFive Studio?</h3>
              <p>Connect directly with Abhimanyu and our multidisciplinary studio team to discuss your vision or floor plan.</p>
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
