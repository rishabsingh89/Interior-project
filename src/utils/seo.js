// =====================================================
// EFIVE STUDIO — seo.js
// Canonical Metadata, Route SEO, Open Graph & JSON-LD Schema
// =====================================================

export const SITE_URL = 'https://www.efivestudio.in';
export const STUDIO_NAME = 'Efive Studio';
export const STUDIO_PHONE = '+91 86900 20072';
export const STUDIO_EMAIL = 'abhimanyu@efivestudio.in';
export const INSTAGRAM_URL = 'https://www.instagram.com/efive_studio/';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ar-abhimanyu-285158210/';
export const PINTEREST_URL = 'https://in.pinterest.com/efivestudio/';
export const STORE_URL = 'https://www.efive.store/';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/hero/hero-1.jpg`;

export const ROUTE_SEO_CONFIG = {
  home: {
    path: '/',
    title: 'Architecture, Interior Design & Vastu | Efive Studio',
    description:
      'Custom architecture, interior design, Vastu consultancy & turnkey execution for villas, residences, and commercial spaces across Gurgaon, Noida, Greater Noida & India — Efive Studio.',
    keywords:
      'Efive Studio, architecture studio Gurgaon Noida, interior design Delhi NCR, turnkey villa execution, Vastu consultancy India, luxury residential architects',
    image: DEFAULT_OG_IMAGE,
    robots: 'index, follow',
    breadcrumb: [{ name: 'Home', url: `${SITE_URL}/` }],
  },
  'about-us': {
    path: '/about-us',
    title: 'About Us & Architects Team — Efive Studio',
    description:
      'Meet the architects, Vastu consultants, and technology team behind Efive Studio and EFIVE.store crafting residential & commercial spaces across India.',
    keywords:
      'About Efive Studio, Abhimanyu Kumar architect, Efive Studio team, architecture and interior firm Delhi NCR',
    image: `${SITE_URL}/hero/hero-2-wide.webp`,
    robots: 'index, follow',
    breadcrumb: [
      { name: 'Home', url: `${SITE_URL}/` },
      { name: 'About Us', url: `${SITE_URL}/about-us` },
    ],
  },
  blogs: {
    path: '/blogs',
    title: 'Architecture, Interior & Vastu Blogs — Efive Studio',
    description:
      'Practical guides on climate-responsive villa planning, GFC working drawings, custom interior joinery, 81-Pada Vastu alignment, and construction BOQ cost control.',
    keywords:
      'architecture blog India, interior design tips, 81 pada vastu guide, villa construction cost control, GFC drawings blog',
    image: `${SITE_URL}/hero/hero-3-wide.webp`,
    robots: 'index, follow',
    breadcrumb: [
      { name: 'Home', url: `${SITE_URL}/` },
      { name: 'Blogs', url: `${SITE_URL}/blogs` },
    ],
  },
  'construction-calculator': {
    path: '/construction-calculator',
    title: 'Construction Cost Calculator (India & NCR) — Efive Studio',
    description:
      'Estimate residential villa, bungalow, or commercial building construction & interior finishing costs per sq ft in India with Efive Studio’s interactive calculator.',
    keywords:
      'house construction cost calculator India, building cost per sq ft Gurgaon Noida, villa interior cost estimator, Efive Studio calculator',
    image: `${SITE_URL}/hero/hero-4-wide.webp`,
    robots: 'index, follow',
    breadcrumb: [
      { name: 'Home', url: `${SITE_URL}/` },
      { name: 'Construction Cost Calculator', url: `${SITE_URL}/construction-calculator` },
    ],
  },
  'vastu-calculator': {
    path: '/vastu-calculator',
    title: 'Vastu Cost Calculator & 81-Pada Zone Audit — Efive Studio',
    description:
      'Check directional Vastu alignment for your plot or home across all 9 Mandala zones and calculate consultation or non-destructive Vastu audit scope.',
    keywords:
      'vastu audit calculator, 81 pada vastu zone check, home vastu consultation cost, architectural vastu Gurgaon Noida',
    image: `${SITE_URL}/services/vastu-design.webp`,
    robots: 'index, follow',
    breadcrumb: [
      { name: 'Home', url: `${SITE_URL}/` },
      { name: 'Vastu Calculator', url: `${SITE_URL}/vastu-calculator` },
    ],
  },
  admin: {
    path: '/admin',
    title: 'Admin Dashboard — Efive Studio',
    description: 'Private studio administration workspace for Efive Studio.',
    keywords: 'Efive Studio Admin',
    image: DEFAULT_OG_IMAGE,
    robots: 'noindex, nofollow',
    breadcrumb: [{ name: 'Home', url: `${SITE_URL}/` }],
  },
};

export function toAbsoluteSiteUrl(urlOrPath = '') {
  const val = String(urlOrPath || '').trim();
  if (!val) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(val)) return val;
  return `${SITE_URL}${val.startsWith('/') ? val : `/${val}`}`;
}

export function getRoutePath(page, slug = '') {
  if (page === 'blogs' && slug) {
    return `/blogs/${encodeURIComponent(slug)}`;
  }
  if (page === 'project-detail' && slug) {
    return `/projects/${encodeURIComponent(slug)}`;
  }
  return ROUTE_SEO_CONFIG[page]?.path || '/';
}

function upsertMetaTag(attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertDynamicJsonLd(graph) {
  if (typeof document === 'undefined') return;
  const id = 'efive-dynamic-schema';
  let script = document.getElementById(id);
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

export function applyRouteSeo({ page, activeBlogPost = null, activeShowcaseProject = null }) {
  if (typeof document === 'undefined') return ROUTE_SEO_CONFIG.home.title;

  const base = ROUTE_SEO_CONFIG[page] || ROUTE_SEO_CONFIG.home;
  const isBlogArticle = page === 'blogs' && activeBlogPost && activeBlogPost.id;
  const isProjectDetail = page === 'project-detail' && activeShowcaseProject && activeShowcaseProject.slug;

  const title = isBlogArticle
    ? `${activeBlogPost.title} | Efive Studio Journal`
    : isProjectDetail
      ? activeShowcaseProject.seoTitle ||
        `${activeShowcaseProject.code}${
          activeShowcaseProject.projectName && activeShowcaseProject.projectName !== activeShowcaseProject.code
            ? ` — ${activeShowcaseProject.projectName}`
            : ''
        } | Efive Studio`
      : base.title;
  const description = isBlogArticle
    ? String(activeBlogPost.excerpt || base.description).trim()
    : isProjectDetail
      ? String(
          activeShowcaseProject.metaDescription ||
            activeShowcaseProject.description ||
            `${activeShowcaseProject.projectTitle || activeShowcaseProject.subtitle} in ${activeShowcaseProject.location || 'India'} by Efive Studio.`
        ).trim()
      : base.description;
  const path = isBlogArticle
    ? `/blogs/${encodeURIComponent(activeBlogPost.id)}`
    : isProjectDetail
      ? `/projects/${encodeURIComponent(activeShowcaseProject.slug)}`
      : base.path;
  const canonicalUrl = `${SITE_URL}${path}`;
  const ogImage = isBlogArticle
    ? toAbsoluteSiteUrl(activeBlogPost.coverImage)
    : isProjectDetail
      ? toAbsoluteSiteUrl(activeShowcaseProject.coverImage || activeShowcaseProject.images?.[0]?.image)
      : base.image;
  const ogType = isBlogArticle || isProjectDetail ? 'article' : 'website';

  document.title = title;
  upsertCanonicalLink(canonicalUrl);
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'keywords', base.keywords);
  upsertMetaTag('name', 'robots', base.robots);

  upsertMetaTag('property', 'og:title', title);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:type', ogType);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', ogImage);

  upsertMetaTag('name', 'twitter:title', title);
  upsertMetaTag('name', 'twitter:description', description);
  upsertMetaTag('name', 'twitter:image', ogImage);

  const breadcrumbItems = isBlogArticle
    ? [
        { name: 'Home', url: `${SITE_URL}/` },
        { name: 'Blogs', url: `${SITE_URL}/blogs` },
        { name: activeBlogPost.title, url: canonicalUrl },
      ]
    : isProjectDetail
      ? [
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Projects', url: `${SITE_URL}/#latest-projects` },
          {
            name:
              activeShowcaseProject.projectName && activeShowcaseProject.projectName !== activeShowcaseProject.code
                ? activeShowcaseProject.projectName
                : activeShowcaseProject.code,
            url: canonicalUrl,
          },
        ]
      : base.breadcrumb;

  const graph = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: item.url,
      })),
    },
  ];

  if (isProjectDetail) {
    graph.push({
      '@type': 'CreativeWork',
      name:
        activeShowcaseProject.projectName && activeShowcaseProject.projectName !== activeShowcaseProject.code
          ? `${activeShowcaseProject.code}: ${activeShowcaseProject.projectName}`
          : activeShowcaseProject.code,
      description,
      image: [ogImage],
      creator: {
        '@id': `${SITE_URL}/#organization`,
      },
      locationCreated: activeShowcaseProject.location || 'India',
      url: canonicalUrl,
    });
  } else if (isBlogArticle) {
    graph.push({
      '@type': 'BlogPosting',
      headline: activeBlogPost.title,
      description,
      image: [ogImage],
      articleSection: activeBlogPost.category || 'Architecture',
      author: {
        '@type': 'Organization',
        name: activeBlogPost.author || 'efivestudio',
        url: `${SITE_URL}/`,
      },
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
    });
  } else if (page === 'construction-calculator' || page === 'vastu-calculator') {
    graph.push({
      '@type': 'WebApplication',
      name: base.title.replace(' — Efive Studio', ''),
      url: canonicalUrl,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'All',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
      provider: {
        '@id': `${SITE_URL}/#organization`,
      },
    });
  }

  upsertDynamicJsonLd(graph);
  return title;
}
