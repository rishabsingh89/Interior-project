export const STUDIO_WHATSAPP_NUMBER = '918690020072';

const PAGE_CONTEXT = {
  'about-us': {
    source: 'About Us & Studio Leadership',
    interest: 'Architecture, Interiors & Vastu Consultation',
  },
  blogs: {
    source: 'Design Journal & Blogs',
    interest: 'Architecture, Interiors or Vastu Guidance',
  },
  'construction-calculator': {
    source: 'Construction Cost Calculator',
    interest: 'Construction Estimate & BOQ Consultation',
  },
  'vastu-calculator': {
    source: 'Vastu Cost Calculator',
    interest: '81-Pada Vastu Consultation & Zone Audit',
  },
};

const HOME_SECTION_CONTEXT = {
  hero: {
    source: 'Home — Efive Studio',
    interest: 'Architecture / Interior Design / Vastu',
  },
  'latest-projects': {
    source: 'Our Latest Project Portfolio',
    interest: 'Architecture & Turnkey Interior Execution',
  },
  services: {
    source: 'Our Core Services',
    interest: 'Architecture Design / Interior Design / Vastu Design',
  },
  projects: {
    source: 'Project Typologies',
    interest: 'Residential Villa / Commercial / Hospitality Project',
  },
  process: {
    source: 'Our 5-Step Process',
    interest: 'Design Workflow & Execution Timeline',
  },
  'why-us': {
    source: 'The Efive Experience',
    interest: 'Architectural Planning, Interiors & Vastu',
  },
  contact: {
    source: 'Studio Enquiry Desk',
    interest: 'Project Discussion & Appointment',
  },
};

/**
 * Resolve page/section context so outgoing WhatsApp inquiries reflect where
 * the visitor initiated contact.
 */
export function resolveWhatsAppContext({ page = 'home', section = 'hero' } = {}) {
  if (page && page !== 'home' && PAGE_CONTEXT[page]) {
    return PAGE_CONTEXT[page];
  }
  return HOME_SECTION_CONTEXT[section] || HOME_SECTION_CONTEXT.hero;
}

/**
 * Build a systematic, structured WhatsApp inquiry template ready to send cleanly.
 */
export function buildStudioWhatsAppMessage({ page = 'home', section = 'hero' } = {}) {
  const ctx = resolveWhatsAppContext({ page, section });
  return [
    '*EFIVE STUDIO — NEW STUDIO ENQUIRY*',
    '',
    'Hello Team Efive Studio,',
    'I visited your website and would like to discuss my upcoming project with your team.',
    '',
    '*Enquiry Context:*',
    `• Page / Section: ${ctx.source}`,
    `• Service Interest: ${ctx.interest}`,
    '',
    '*Project Details (feel free to fill before sending):*',
    '• Name: ',
    '• City / Site Location: ',
    '• Property Type: ',
    '• Plot / Built-Up Area (sq ft): ',
    '• Brief Requirement: ',
    '',
    'Kindly guide me with the next steps and available consultation slots. Thank you!',
  ].join('\n');
}

/**
 * Return a complete, URL-encoded wa.me link for Efive Studio (+91 86900 20072).
 */
export function buildStudioWhatsAppHref(context = {}) {
  const message = buildStudioWhatsAppMessage(context);
  return `https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
