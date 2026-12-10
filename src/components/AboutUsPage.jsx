import {
  CORE_SPECIALIZATIONS,
  DEFAULT_TEAM_MEMBERS,
  STUDIO_PILLARS,
} from '../data/teamData';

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

function LeadershipSpotlight({ member, reversed = false, accent = 'gold', subLabel, captionRole }) {
  if (!member) return null;

  const detailsBlock = (
    <div className="founder-left-col">
      <div className="founder-header-block">
        <span className="founder-role-eyebrow">
          {member.num} · {member.role}
        </span>
        <h3 className="founder-name">{member.name}</h3>
        <p className="founder-ventures">
          {subLabel}
          {member.storeUrl && (
            <>
              {' '}
              <a
                href={member.storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="founder-inline-link"
              >
                EFIVE.store ↗
              </a>
            </>
          )}
        </p>
      </div>

      <div className="founder-bio-paragraphs">
        {member.bio
          .split(/\n\s*\n/)
          .filter(Boolean)
          .map((paragraph, pIdx) => (
            <p key={pIdx}>{paragraph}</p>
          ))}
      </div>

      {member.vision && (
        <blockquote className="founder-vision-quote">
          “{member.vision}”
        </blockquote>
      )}

      <div className="team-tags founder-tags">
        {(member.tags || []).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>

      {(member.email || member.linkedin || member.storeUrl) && (
        <div className="founder-footer-row">
          <div className="founder-connect-links">
            {member.email && (
              <a href={`mailto:${member.email}`} className="founder-meta-link">
                <i className="fa fa-envelope" /> {member.email}
              </a>
            )}
            {member.linkedin && (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="founder-meta-link"
              >
                <i className="fab fa-linkedin-in" /> LinkedIn ↗
              </a>
            )}
            {member.storeUrl && (
              <a
                href={member.storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="founder-meta-link"
              >
                <i className="fa fa-couch" /> EFIVE.store ↗
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const portraitBlock = (
    <div className="founder-right-col">
      <div className="founder-portrait-stage founder-portrait-stage--static">
        <div className={`founder-portrait-ring founder-portrait-ring--${accent}`}>
          {member.photo ? (
            <img
              src={member.photo}
              alt={`${member.name} — ${member.role}`}
              className="founder-portrait-img"
            />
          ) : (
            <div className="founder-portrait-monogram" aria-label={`${member.name} monogram`}>
              <span className="founder-monogram-initials">{member.initials}</span>
              <small>Software · AI · Web</small>
            </div>
          )}
        </div>

        <div className="founder-portrait-caption">
          <strong>{member.name}</strong>
          <span>{captionRole}</span>
        </div>
      </div>
    </div>
  );

  return (
    <article
      className={`founder-spotlight-card founder-spotlight-card--${accent} ${
        reversed ? 'founder-spotlight-card--reversed' : ''
      }`}
    >
      {reversed ? (
        <>
          {portraitBlock}
          {detailsBlock}
        </>
      ) : (
        <>
          {detailsBlock}
          {portraitBlock}
        </>
      )}
    </article>
  );
}

export default function AboutUsPage({ onBackHome, onSwitchPage, onStartProject }) {
  const founderMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'abhimanyu') || DEFAULT_TEAM_MEMBERS[0];
  const coFounderMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'rishabh');
  const architectMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'ajay');
  const internArchitectMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'adarsh');
  const coreTeamMembers = DEFAULT_TEAM_MEMBERS.filter(
    (m) =>
      m.id !== 'abhimanyu' &&
      m.id !== 'rishabh' &&
      m.id !== 'ajay' &&
      m.id !== 'adarsh'
  );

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

      {/* ─── FOUNDERS SPOTLIGHT & LEADERSHIP TEAM ─── */}
      <section className="about-team-section">
        <div className="container">
          <div className="about-team-header">
            <div>
              <span className="about-page-eyebrow">Founders &amp; Leadership</span>
              <h2 className="about-section-heading">
                The Minds Behind EFive Studio. <em>Founders &amp; Leadership.</em>
              </h2>
              <p className="about-section-sub">
                Uniting visionary architectural craftsmanship, Vastu discipline, and full-stack software engineering
                across EFive Studio and EFIVE.store.
              </p>
            </div>
          </div>

          {/* ── 01 FOUNDER & ARCHITECT HORIZONTAL SPOTLIGHT (DETAILS LEFT · IMAGE RIGHT) ── */}
          <LeadershipSpotlight
            member={founderMember}
            reversed={false}
            accent="gold"
            subLabel={<>Founder of <strong>EFive Studio</strong> &amp;</>}
            captionRole="Founder · EFive Studio & EFIVE.store"
          />

          {/* ── 02 CO-FOUNDER & SOFTWARE DEVELOPER SPOTLIGHT (CIRCLE IMAGE LEFT · DETAILS RIGHT) ── */}
          <LeadershipSpotlight
            member={coFounderMember}
            reversed={true}
            accent="emerald"
            subLabel={<>Creator of <strong>EFive Studio Platform</strong> · Co-Founder of</>}
            captionRole="Co-Founder · EFIVE.store · Lead Developer"
          />

          {/* ── 03 ARCHITECT SPOTLIGHT (DETAILS LEFT · CIRCLE IMAGE RIGHT) ── */}
          <LeadershipSpotlight
            member={architectMember}
            reversed={false}
            accent="amber"
            subLabel={<>Project Architect at <strong>EFive Studio</strong> · Design &amp; Site Execution</>}
            captionRole="Architect · EFive Studio"
          />

          {/* ── 04 ARCHITECTURE INTERN & FREELANCER SPOTLIGHT (CIRCLE IMAGE LEFT · DETAILS RIGHT) ── */}
          <LeadershipSpotlight
            member={internArchitectMember}
            reversed={true}
            accent="sky"
            subLabel={<>Architecture Intern &amp; Freelancer at <strong>EFive Studio</strong> · 2D/3D &amp; Spatial Concepts</>}
            captionRole="Architecture Intern & Freelancer · EFive Studio"
          />

          {/* ── CORE LEADERSHIP & STUDIO TEAM GRID ── */}
          <div className="team-subgrid-head">
            <span>Core Studio Team</span>
          </div>

          <div className="team-grid team-grid--duo">
            {coreTeamMembers.map((member) => (
              <article key={member.id} className="team-card team-card--static">
                <div className={`team-photo-slot ${member.photo ? 'has-photo' : 'team-photo-slot--crest'}`}>
                  <span className="team-slot-num">{member.num}</span>

                  {member.photo ? (
                    <>
                      <img src={member.photo} alt={member.name} className="team-photo-img" />
                      <div className="team-photo-scrim" />
                    </>
                  ) : (
                    <div className="team-photo-empty">
                      <div className="team-avatar-crest">
                        <span>{member.initials}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="team-card-body">
                  <span className="team-dept">{member.department}</span>
                  <div className="team-name-row">
                    <h3>{member.name}</h3>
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
                </div>
              </article>
            ))}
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
