import { DEFAULT_TEAM_MEMBERS } from '../data/teamData';

function LeadershipSpotlight({ member, reversed = false, accent = 'gold', subLabel, captionRole }) {
  if (!member) return null;

  const detailsBlock = (
    <div className="founder-left-col">
      <div className="founder-header-block">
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

export default function AboutUsPage({ onBackHome, onStartProject }) {
  const founderMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'abhimanyu') || DEFAULT_TEAM_MEMBERS[0];
  const coFounderMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'rishabh');
  const architectMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'ajay');
  const internArchitectMember =
    DEFAULT_TEAM_MEMBERS.find((m) => m.id === 'adarsh');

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
          </div>

          <div className="about-page-hero-grid about-page-hero-grid--single">
            {/* FULL-WIDTH PANEL: ABOUT EFIVE STUDIO & OUR VISION */}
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

              <blockquote className="about-vision-inline">
                <span className="about-vision-inline-label">Our Vision:</span>{' '}
                To redefine modern spaces through innovation, creativity, and design excellence.
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* ─── TEAM SPOTLIGHTS ─── */}
      <section className="about-team-section">
        <div className="container">
          <div className="about-team-header">
            <div>
              <h2 className="about-section-heading">
                The Minds Behind EFive Studio
              </h2>
              <p className="about-section-sub">
                Uniting visionary architectural craftsmanship, Vastu discipline, and full-stack software engineering
                across EFive Studio and EFIVE.store.
              </p>
            </div>
          </div>

          {/* ── 01 FOUNDER & ARCHITECT HORIZONTAL SPOTLIGHT (CIRCLE IMAGE LEFT · DETAILS RIGHT) ── */}
          <LeadershipSpotlight
            member={founderMember}
            reversed={true}
            accent="gold"
            subLabel={<>Founder · Architect &amp; Vastu Consultant — <strong>EFive Studio</strong> &amp;</>}
            captionRole="Founder · EFive Studio & EFIVE.store"
          />

          {/* ── 02 CO-FOUNDER & SOFTWARE DEVELOPER SPOTLIGHT (CIRCLE IMAGE LEFT · DETAILS RIGHT) ── */}
          <LeadershipSpotlight
            member={coFounderMember}
            reversed={true}
            accent="emerald"
            subLabel={<>Software Developer &amp; Freelancer · Creator of <strong>EFive Studio</strong> · Co-Founder of</>}
            captionRole="Co-Founder · EFIVE.store · Lead Developer"
          />

          {/* ── 03 ARCHITECT SPOTLIGHT (CIRCLE IMAGE LEFT · DETAILS RIGHT) ── */}
          <LeadershipSpotlight
            member={architectMember}
            reversed={true}
            accent="amber"
            subLabel={<>Architect at <strong>EFive Studio</strong> · Design &amp; On-Site Execution</>}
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
        </div>
      </section>

      {/* ─── STUDIO CONSULTATION BANNER ─── */}
      <section className="about-pillars-section">
        <div className="container">
          <div className="about-cta-banner">
            <div>
              <span className="about-page-eyebrow">India &amp; International Markets</span>
              <h3>Ready to Transform Your Space With EFive Studio?</h3>
              <p>Connect directly with Abhimanyu Kumar and our multidisciplinary studio team to discuss your vision or floor plan.</p>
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
