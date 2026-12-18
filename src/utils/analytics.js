export const GA_MEASUREMENT_ID = 'G-WHCLE0KFES';
export const GTM_CONTAINER_REFERENCE = 'GTM-WZVM2CK3';

const CONSENT_STORAGE_KEY = 'efive_analytics_consent';
const ALLOWED_QUERY_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
]);

const VIRTUAL_PAGE_PATHS = {
  home: '/',
  'about-us': '/about-us',
  blogs: '/blogs',
  'construction-calculator': '/construction-calculator',
  'vastu-calculator': '/vastu-calculator',
};

let lastTrackedView = '';

/**
 * Check whether the visitor opted out via Do Not Track, Global Privacy Control,
 * or explicit stored consent denial.
 */
export function hasAnalyticsOptOut() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  if (
    navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' ||
    navigator.msDoNotTrack === '1' ||
    navigator.globalPrivacyControl === true
  ) {
    return true;
  }
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) === 'denied';
  } catch {
    return false;
  }
}

/**
 * Strip non-campaign query parameters and potential email/phone patterns so no
 * personally identifiable information is forwarded to Google Analytics.
 */
function buildSanitizedQuery(searchString) {
  if (!searchString) return '';
  const params = new URLSearchParams(searchString);
  const safeParams = new URLSearchParams();

  for (const [key, value] of params.entries()) {
    const normalizedKey = key.toLowerCase();
    if (!ALLOWED_QUERY_KEYS.has(normalizedKey)) continue;
    const trimmed = String(value || '').trim();
    if (!trimmed || /@/.test(trimmed) || /\+?\d[\d\s-]{6,}/.test(trimmed)) continue;
    safeParams.set(normalizedKey, trimmed.slice(0, 120));
  }

  const serialized = safeParams.toString();
  return serialized ? `?${serialized}` : '';
}

/**
 * Update Google Consent Mode state cleanly at runtime while keeping ad signals denied.
 */
export function setAnalyticsConsent(granted) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, granted ? 'granted' : 'denied');
  } catch {
    // Ignore storage access errors in private browsing contexts
  }
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: granted && !hasAnalyticsOptOut() ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
}

/**
 * Emit a deduplicated, PII-free GA4 page_view event for public SPA routes.
 * Excludes private admin paths and suppresses duplicate consecutive hits.
 */
export function trackPageView({ page, title, path = '' }) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  if (page === 'admin' || window.location.pathname.toLowerCase().startsWith('/admin')) {
    return;
  }

  const basePath = path || VIRTUAL_PAGE_PATHS[page];
  if (!basePath) return;

  if (hasAnalyticsOptOut()) {
    setAnalyticsConsent(false);
    return;
  }

  const safeQuery = buildSanitizedQuery(window.location.search);
  const pagePath = `${basePath}${safeQuery}`;
  const dedupeKey = `${pagePath}|${title || ''}`;
  if (dedupeKey === lastTrackedView) return;
  lastTrackedView = dedupeKey;

  window.gtag('event', 'page_view', {
    page_title: title || document.title,
    page_path: pagePath,
    page_location: `${window.location.origin}${pagePath}`,
    send_to: GA_MEASUREMENT_ID,
  });
}

if (typeof window !== 'undefined') {
  window.efiveSetAnalyticsConsent = setAnalyticsConsent;
}
