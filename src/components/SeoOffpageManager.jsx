import { useState, useEffect, useMemo } from 'react';
import { getStoredAdminPassword } from '../data/latestProjectsStore';
import {
  OFF_PAGE_CATEGORIES,
  OFF_PAGE_TASKS,
  SEO_DESCRIPTIONS,
  STUDIO_NAP,
} from '../data/seoOffpageData';
import { DEFAULT_BLOG_POSTS } from '../data/blogsStore';

const SEO_PROGRESS_STORAGE_KEY = 'efive_seo_offpage_progress_v1';

function loadSavedProgress() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SEO_PROGRESS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function SeoOffpageManager({
  blogState,
  passwordFallback = '',
  onAuthError,
}) {
  const [selectedCat, setSelectedCat] = useState('All');
  const [progressMap, setProgressMap] = useState(() => loadSavedProgress());
  const [copiedId, setCopiedId] = useState('');
  const [isPinging, setIsPinging] = useState(false);
  const [pingStatus, setPingStatus] = useState('');
  const [pingError, setPingError] = useState('');

  const blogPosts = useMemo(() => {
    return Array.isArray(blogState?.posts) && blogState.posts.length > 0
      ? blogState.posts
      : DEFAULT_BLOG_POSTS;
  }, [blogState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SEO_PROGRESS_STORAGE_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore storage quota errors
    }
  }, [progressMap]);

  const filteredTasks = useMemo(() => {
    if (selectedCat === 'All') return OFF_PAGE_TASKS;
    return OFF_PAGE_TASKS.filter((task) => task.category === selectedCat);
  }, [selectedCat]);

  const completedCount = useMemo(
    () => OFF_PAGE_TASKS.filter((t) => Boolean(progressMap[t.id]?.done)).length,
    [progressMap]
  );

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? '' : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleTaskDone = (taskId) => {
    setProgressMap((prev) => ({
      ...prev,
      [taskId]: {
        ...(prev[taskId] || {}),
        done: !prev[taskId]?.done,
        updatedAt: new Date().toISOString().slice(0, 10),
      },
    }));
  };

  const updateTaskNote = (taskId, liveBacklink) => {
    setProgressMap((prev) => ({
      ...prev,
      [taskId]: {
        ...(prev[taskId] || {}),
        liveBacklink,
      },
    }));
  };

  const handlePingIndexNow = async () => {
    const activePassword = getStoredAdminPassword() || passwordFallback;
    const allUrls = [
      'https://www.efivestudio.in/',
      'https://www.efivestudio.in/about-us',
      'https://www.efivestudio.in/blogs',
      'https://www.efivestudio.in/construction-calculator',
      'https://www.efivestudio.in/vastu-calculator',
      ...blogPosts.map((p) => `https://www.efivestudio.in/blogs/${encodeURIComponent(p.id)}`),
    ];

    setIsPinging(true);
    setPingStatus('');
    setPingError('');
    try {
      const res = await fetch('/api/indexnow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': activePassword,
        },
        body: JSON.stringify({ urls: allUrls }),
      });
      if (res.status === 401) {
        onAuthError?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'IndexNow ping failed');
      }
      setPingStatus(
        data?.ok
          ? `Pinged IndexNow for ${data.submittedCount || allUrls.length} URLs (HTTP ${data.status}). Sitemap & RSS are live!`
          : `IndexNow responded with status ${data?.status || 'pending'}. Your Sitemap (${data?.sitemapUrl}) & RSS (${data?.rssUrl}) are live for Search Console.`
      );
    } catch (err) {
      setPingError(err?.message || 'Unable to reach IndexNow right now.');
    } finally {
      setIsPinging(false);
    }
  };

  const handleExportLog = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      website: STUDIO_NAP.website,
      tasks: OFF_PAGE_TASKS.map((t) => ({
        id: t.id,
        category: t.category,
        title: t.title,
        done: Boolean(progressMap[t.id]?.done),
        liveBacklink: progressMap[t.id]?.liveBacklink || '',
        updatedAt: progressMap[t.id]?.updatedAt || '',
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `efive-seo-backlinks-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const coreUrls = [
    { label: 'Home Page', url: 'https://www.efivestudio.in/' },
    { label: 'About Us', url: 'https://www.efivestudio.in/about-us' },
    { label: 'Blogs Home', url: 'https://www.efivestudio.in/blogs' },
    { label: 'Construction Calculator', url: 'https://www.efivestudio.in/construction-calculator' },
    { label: 'Vastu Calculator', url: 'https://www.efivestudio.in/vastu-calculator' },
    { label: 'XML Sitemap (Submit to GSC)', url: 'https://www.efivestudio.in/sitemap.xml' },
    { label: 'RSS Feed (Ping / Syndication)', url: 'https://www.efivestudio.in/rss.xml' },
  ];

  return (
    <div className="seo-admin-root">
      {/* HEADER */}
      <div className="blogs-admin-topbar">
        <div>
          <span className="blogs-admin-eyebrow">Search Console · Off-Page SEO &amp; Backlinks</span>
          <h3>SEO &amp; Off-Page Submission Command Center</h3>
          <p>
            Clean shareable URLs, dynamic Sitemap &amp; RSS Feed, 1-click IndexNow ping, verified NAP details, and copy-ready drafts for GMB, SMO, SBM, Directories, Classifieds, Image &amp; Web 2.0 submissions.
          </p>
        </div>

        <div className="blogs-admin-topbar-actions">
          <button
            type="button"
            className="btn btn-gold"
            onClick={handlePingIndexNow}
            disabled={isPinging}
          >
            <i className={`fa ${isPinging ? 'fa-spinner fa-spin' : 'fa-satellite-dish'}`} />{' '}
            {isPinging ? 'Pinging IndexNow...' : 'Ping Search Engines (IndexNow)'}
          </button>
          <button
            type="button"
            className="blogs-admin-view-btn"
            onClick={handleExportLog}
          >
            <i className="fa fa-download" /> Export Backlink Log
          </button>
        </div>
      </div>

      {(pingStatus || pingError) && (
        <div
          className={`blogs-admin-banner ${pingError ? 'is-error' : 'is-success'}`}
          role="status"
        >
          <i className={`fa ${pingError ? 'fa-exclamation-circle' : 'fa-check-circle'}`} />
          <span>{pingError || pingStatus}</span>
        </div>
      )}

      {/* TOP 2-COLUMN CARDS: VERIFIED NAP + INDEXABLE SHAREABLE URLS */}
      <div className="seo-cards-grid">
        <section className="seo-panel-card">
          <div className="seo-panel-head">
            <h4><i className="fa fa-address-card" /> Verified NAP &amp; Official Profiles</h4>
            <button
              type="button"
              className="seo-copy-chip"
              onClick={() =>
                handleCopy(
                  'nap-all',
                  `${STUDIO_NAP.name} — ${STUDIO_NAP.tagline}\nWebsite: ${STUDIO_NAP.website}\nPhone: ${STUDIO_NAP.phone}\nEmail: ${STUDIO_NAP.email}\nLocations: ${STUDIO_NAP.serviceAreas}\nInstagram: ${STUDIO_NAP.instagram}\nLinkedIn: ${STUDIO_NAP.linkedin}\nPinterest: ${STUDIO_NAP.pinterest}`
                )
              }
            >
              <i className={`fa ${copiedId === 'nap-all' ? 'fa-check' : 'fa-copy'}`} />{' '}
              {copiedId === 'nap-all' ? 'Copied NAP' : 'Copy Full NAP'}
            </button>
          </div>

          <div className="seo-kv-list">
            {[
              ['Brand', STUDIO_NAP.name],
              ['Website', STUDIO_NAP.website],
              ['Phone / WA', STUDIO_NAP.phone],
              ['Email', STUDIO_NAP.email],
              ['Areas', STUDIO_NAP.serviceAreas],
              ['Instagram', STUDIO_NAP.instagram],
              ['LinkedIn', STUDIO_NAP.linkedin],
              ['Pinterest', STUDIO_NAP.pinterest],
            ].map(([label, val]) => (
              <div key={label} className="seo-kv-row">
                <span>{label}</span>
                <code>{val}</code>
                <button
                  type="button"
                  aria-label={`Copy ${label}`}
                  onClick={() => handleCopy(`nap-${label}`, val)}
                >
                  <i className={`fa ${copiedId === `nap-${label}` ? 'fa-check' : 'fa-copy'}`} />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="seo-panel-card">
          <div className="seo-panel-head">
            <h4><i className="fa fa-sitemap" /> Indexable Pages, Sitemap &amp; Blog Backlink URLs</h4>
            <span className="seo-count-badge">{coreUrls.length + blogPosts.length} Live URLs</span>
          </div>

          <div className="seo-url-scroll">
            {coreUrls.map((item) => (
              <div key={item.url} className="seo-kv-row">
                <span>{item.label}</span>
                <code>{item.url}</code>
                <button
                  type="button"
                  aria-label={`Copy ${item.label}`}
                  onClick={() => handleCopy(item.url, item.url)}
                >
                  <i className={`fa ${copiedId === item.url ? 'fa-check' : 'fa-copy'}`} />
                </button>
              </div>
            ))}
            {blogPosts.map((post, idx) => {
              const postUrl = `https://www.efivestudio.in/blogs/${post.id}`;
              return (
                <div key={post.id} className="seo-kv-row">
                  <span>Blog #{idx + 1}</span>
                  <code title={post.title}>{postUrl}</code>
                  <button
                    type="button"
                    aria-label={`Copy ${post.title}`}
                    onClick={() => handleCopy(postUrl, postUrl)}
                  >
                    <i className={`fa ${copiedId === postUrl ? 'fa-check' : 'fa-copy'}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* COPY-READY DESCRIPTIONS & KEYWORDS FOR DIRECTORIES / GMB / PROFILES */}
      <section className="seo-panel-card" style={{ marginBottom: '1.25rem' }}>
        <div className="seo-panel-head">
          <h4><i className="fa fa-file-alt" /> Copy-Ready Descriptions &amp; Target Keywords (Directory / Listing / Profile)</h4>
        </div>
        <div className="seo-descriptions-grid">
          {[
            ['Short Bio (~150 chars)', 'desc-short', SEO_DESCRIPTIONS.short],
            ['Medium Business Listing (~350 chars)', 'desc-med', SEO_DESCRIPTIONS.medium],
            ['Long Profile / Web 2.0 Intro (~700 chars)', 'desc-long', SEO_DESCRIPTIONS.long],
            ['Target SEO Keywords & Tags', 'desc-kw', SEO_DESCRIPTIONS.keywords],
          ].map(([title, key, text]) => (
            <div key={key} className="seo-desc-box">
              <div className="seo-desc-top">
                <strong>{title}</strong>
                <button
                  type="button"
                  className="seo-copy-chip"
                  onClick={() => handleCopy(key, text)}
                >
                  <i className={`fa ${copiedId === key ? 'fa-check' : 'fa-copy'}`} />{' '}
                  {copiedId === key ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OFF-PAGE SEO CHECKLIST & BACKLINK TRACKER */}
      <section className="seo-panel-card">
        <div className="seo-panel-head">
          <h4>
            <i className="fa fa-tasks" /> Off-Page Activity Checklist &amp; Backlink Tracker ({completedCount}/{OFF_PAGE_TASKS.length} Done)
          </h4>
        </div>

        <div className="blogs-section-pills" style={{ marginBottom: '1rem' }}>
          {OFF_PAGE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`blogs-section-chip ${selectedCat === cat ? 'active' : ''}`}
              onClick={() => setSelectedCat(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="seo-tasks-list">
          {filteredTasks.map((task) => {
            const state = progressMap[task.id] || {};
            return (
              <article key={task.id} className={`seo-task-card ${state.done ? 'is-done' : ''}`}>
                <div className="seo-task-top">
                  <label className="seo-task-check">
                    <input
                      type="checkbox"
                      checked={Boolean(state.done)}
                      onChange={() => toggleTaskDone(task.id)}
                    />
                    <span>{task.title}</span>
                  </label>

                  <div className="seo-task-badges">
                    <span className="blogs-popup-tag">{task.category}</span>
                    <span className="seo-freq-pill">{task.frequency}</span>
                  </div>
                </div>

                <div className="seo-task-copy-box">
                  <div className="seo-task-copy-row">
                    <strong>Suggested Title:</strong>
                    <span>{task.copyTitle}</span>
                    <button
                      type="button"
                      className="seo-copy-chip"
                      onClick={() => handleCopy(`${task.id}-t`, task.copyTitle)}
                    >
                      {copiedId === `${task.id}-t` ? 'Copied' : 'Copy Title'}
                    </button>
                  </div>
                  <div className="seo-task-copy-row">
                    <strong>Draft / Caption / Details:</strong>
                    <p>{task.copyText}</p>
                    <button
                      type="button"
                      className="seo-copy-chip"
                      onClick={() => handleCopy(`${task.id}-c`, task.copyText)}
                    >
                      {copiedId === `${task.id}-c` ? 'Copied' : 'Copy Text'}
                    </button>
                  </div>
                </div>

                <div className="seo-task-footer">
                  <a
                    href={task.targetPlatform}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="seo-platform-link"
                  >
                    <i className="fa fa-external-link-alt" /> Open Platform
                  </a>
                  <button
                    type="button"
                    className="seo-copy-chip"
                    onClick={() => handleCopy(`${task.id}-u`, task.targetUrl)}
                  >
                    {copiedId === `${task.id}-u` ? 'Copied Target URL' : 'Copy Target URL'}
                  </button>
                  <input
                    type="url"
                    value={state.liveBacklink || ''}
                    onChange={(e) => updateTaskNote(task.id, e.target.value)}
                    placeholder="Paste submitted live backlink URL here to track..."
                    aria-label={`Live backlink URL for ${task.title}`}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
