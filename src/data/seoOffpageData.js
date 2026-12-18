// =====================================================
// EFIVE STUDIO — seoOffpageData.js
// Verified NAP, Copy-Ready Descriptions & Off-Page SEO Playbook
// =====================================================

export const STUDIO_NAP = {
  name: 'Efive Studio',
  tagline: 'Thoughtful Architecture, Interiors & Vastu',
  website: 'https://www.efivestudio.in/',
  sitemap: 'https://www.efivestudio.in/sitemap.xml',
  rss: 'https://www.efivestudio.in/rss.xml',
  phone: '+91 86900 20072',
  email: 'abhimanyu@efivestudio.in',
  serviceAreas: 'Gurgaon, Noida, Greater Noida, Delhi NCR & Pan-India',
  instagram: 'https://www.instagram.com/efive_studio/',
  linkedin: 'https://www.linkedin.com/in/ar-abhimanyu-285158210/',
  pinterest: 'https://in.pinterest.com/efivestudio/',
  store: 'https://www.efive.store/',
};

export const SEO_DESCRIPTIONS = {
  short:
    'Efive Studio — Custom Architecture, Interior Design, 81-Pada Vastu Consultancy & Turnkey Villa Execution across Gurgaon, Noida, Greater Noida & India.',
  medium:
    'Efive Studio is an architecture, interior design, and Vastu consultancy practice serving Gurgaon, Noida, Greater Noida, Delhi NCR, and Pan-India. We deliver concept-to-GFC working drawings, 3D visualization, itemized BOQs, bespoke interiors, and turnkey execution—plus free online Construction Cost & Vastu Calculators at efivestudio.in.',
  long:
    'Efive Studio crafts modern villas, residences, farmhouses, offices, clinics, cafes, and hospitality spaces across Gurgaon, Noida, Greater Noida, and India. Led by Principal Architect Abhimanyu Kumar and team, our practice integrates climate-responsive architecture, custom interior millwork, and scientific 81-Pada Vastu alignment under one roof. From Concept-to-GFC drawings and locked itemized BOQs to on-site turnkey supervision, Efive Studio eliminates cost surprises and delivers timeless spaces. Try our interactive Construction Cost Calculator, 81-Pada Vastu Audit Calculator, and Design Journal at https://www.efivestudio.in/.',
  keywords:
    'Efive Studio, architecture studio Gurgaon, interior designer Noida, Greater Noida architects, luxury villa design India, 81 pada vastu consultant, turnkey interior execution Delhi NCR, construction cost calculator India, GFC working drawings, modern house elevation design',
};

export const OFF_PAGE_CATEGORIES = [
  'All',
  'Search Console & Index',
  'GMB Activity',
  'SMO Posts',
  'Directory & Listing',
  'SBM',
  'Image Submission',
  'Profile Submission',
  'Classified',
  'Web 2.0 & Content',
];

export const OFF_PAGE_TASKS = [
  {
    id: 'gsc-sitemap-submit',
    category: 'Search Console & Index',
    title: 'Google Search Console — Submit Sitemap & Inspect URLs',
    targetPlatform: 'https://search.google.com/search-console',
    targetUrl: 'https://www.efivestudio.in/sitemap.xml',
    copyTitle: 'Efive Studio XML Sitemap',
    copyText:
      'Submit https://www.efivestudio.in/sitemap.xml in Google Search Console -> Sitemaps, then run URL Inspection on /, /about-us, /blogs, /construction-calculator, /vastu-calculator and each /blogs/<slug>.',
    frequency: 'Once + after new blogs',
  },
  {
    id: 'bing-indexnow-submit',
    category: 'Search Console & Index',
    title: 'Bing Webmaster Tools & IndexNow Ping',
    targetPlatform: 'https://www.bing.com/webmasters',
    targetUrl: 'https://www.efivestudio.in/rss.xml',
    copyTitle: 'Efive Studio RSS & IndexNow Ping',
    copyText:
      'Import site from Google Search Console into Bing Webmaster Tools, submit https://www.efivestudio.in/sitemap.xml and https://www.efivestudio.in/rss.xml, and use the Ping IndexNow button above whenever new content goes live.',
    frequency: 'Weekly / On publish',
  },
  {
    id: 'gmb-profile-posts',
    category: 'GMB Activity',
    title: 'Google Business Profile (GMB) — Weekly Update & Service Post',
    targetPlatform: 'https://business.google.com/',
    targetUrl: 'https://www.efivestudio.in/construction-calculator',
    copyTitle: 'Estimate Your Villa Construction & Interior Cost — Efive Studio',
    copyText:
      'Planning a home or villa in Gurgaon, Noida, or Greater Noida? Check exact per-sq-ft architectural, interior & turnkey costs instantly using Efive Studio’s Construction Cost Calculator: https://www.efivestudio.in/construction-calculator | Call/WhatsApp: +91 86900 20072',
    frequency: '2x Weekly',
  },
  {
    id: 'gmb-vastu-post',
    category: 'GMB Activity',
    title: 'Google Business Profile (GMB) — 81-Pada Vastu Audit Offer',
    targetPlatform: 'https://business.google.com/',
    targetUrl: 'https://www.efivestudio.in/vastu-calculator',
    copyTitle: 'Free Directional Vastu Check & 81-Pada Audit — Efive Studio',
    copyText:
      'Audit your residence or plot across all 9 Vastu Mandala zones before finalizing your floor plan. Try Efive Studio’s Vastu Zone Calculator online: https://www.efivestudio.in/vastu-calculator | Non-destructive Vastu alignment across Delhi NCR & India.',
    frequency: 'Weekly',
  },
  {
    id: 'smo-instagram-efive',
    category: 'SMO Posts',
    title: 'Instagram (@efive_studio) — Project Carousel / Reel + Link Share',
    targetPlatform: 'https://www.instagram.com/efive_studio/',
    targetUrl: 'https://www.efivestudio.in/blogs',
    copyTitle: 'Climate-Responsive Architecture & Bespoke Interiors | @efive_studio',
    copyText:
      'Thoughtful Architecture, Interiors & 81-Pada Vastu across Gurgaon, Noida & Greater Noida. Explore our latest residential elevations, turnkey villa projects, and free Construction & Vastu Calculators at www.efivestudio.in (link in bio) | Call +91 86900 20072 #efivestudio #architectureindia #interiordesignncr #vastudesign #luxuryvilla',
    frequency: '3x Weekly',
  },
  {
    id: 'smo-linkedin-post',
    category: 'SMO Posts',
    title: 'LinkedIn — Share Blog Insights & Turnkey Case Studies',
    targetPlatform: 'https://www.linkedin.com/in/ar-abhimanyu-285158210/',
    targetUrl: 'https://www.efivestudio.in/blogs/concept-to-gfc-why-drawings-save-construction-cost',
    copyTitle: 'From Concept to GFC: Why Detailed Drawings Save Construction Cost',
    copyText:
      'Most residential construction overruns happen due to incomplete technical coordination before excavation—not material prices. Read our studio breakdown on how locked GFC working drawings and itemized BOQs protect quality & timelines: https://www.efivestudio.in/blogs/concept-to-gfc-why-drawings-save-construction-cost',
    frequency: '2x Weekly',
  },
  {
    id: 'img-pinterest-pins',
    category: 'Image Submission',
    title: 'Pinterest (@efivestudio) — Pin Villa Renders & Interior Photos',
    targetPlatform: 'https://in.pinterest.com/efivestudio/',
    targetUrl: 'https://www.efivestudio.in/',
    copyTitle: 'Modern Indian Villa Elevation & Timber Louver Facade — Efive Studio',
    copyText:
      'Circular oculus concrete cutouts, terracotta jali screens & warm timber louvers designed by Efive Studio (Gurgaon, Noida, Greater Noida). Explore full villa architecture & turnkey interior case studies at https://www.efivestudio.in/',
    frequency: '3–5 Pins Weekly',
  },
  {
    id: 'img-behance-flickr',
    category: 'Image Submission',
    title: 'Behance / Design Galleries — Publish High-Res Project Boards',
    targetPlatform: 'https://www.behance.net/',
    targetUrl: 'https://www.efivestudio.in/',
    copyTitle: 'Efive Studio — Residential Villa & Commercial Interior Portfolio',
    copyText:
      'Architectural concept, GFC detailing, 3D visualization, and turnkey execution across India by Efive Studio. Full project showcase & cost estimator: https://www.efivestudio.in/',
    frequency: 'Monthly per new project',
  },
  {
    id: 'dir-houzz-justdial-indiamart',
    category: 'Directory & Listing',
    title: 'Business Listings — Houzz India, Justdial, IndiaMART & Sulekha',
    targetPlatform: 'https://www.houzz.in/',
    targetUrl: 'https://www.efivestudio.in/',
    copyTitle: 'Efive Studio — Architects, Interior Designers & Vastu Consultants (Delhi NCR)',
    copyText:
      'Name: Efive Studio | Phone: +91 86900 20072 | Email: abhimanyu@efivestudio.in | Website: https://www.efivestudio.in/ | Areas: Gurgaon, Noida, Greater Noida, Delhi NCR & Pan-India | Services: Architecture Design, Interior Design, 81-Pada Vastu Consultancy, Turnkey Execution.',
    frequency: 'Setup + Quarterly update',
  },
  {
    id: 'dir-arch-directories',
    category: 'Directory & Listing',
    title: 'Architecture & Local Directories — Yellow Pages / Design Directories',
    targetPlatform: 'https://www.yellowpages.in/',
    targetUrl: 'https://www.efivestudio.in/about-us',
    copyTitle: 'Efive Studio | Architecture, Interior Design & Vastu Consultancy',
    copyText:
      'Efive Studio delivers concept-to-GFC architecture, bespoke interior joinery, 81-Pada Vastu audits, and turnkey residential/commercial execution across Gurgaon, Noida, Greater Noida & India. Visit https://www.efivestudio.in/about-us',
    frequency: 'Weekly batch (3–5 listings)',
  },
  {
    id: 'sbm-bookmarking',
    category: 'SBM',
    title: 'Social Bookmarking — Diigo, Mix, Scoop.it, Flipboard & Folkd',
    targetPlatform: 'https://www.diigo.com/',
    targetUrl: 'https://www.efivestudio.in/blogs',
    copyTitle: 'Architecture, Interior Design & 81-Pada Vastu Guides — Efive Studio',
    copyText:
      'Bookmark each article URL (/blogs/...) plus /construction-calculator and /vastu-calculator with tags: architecture india, interior design gurgaon noida, vastu tips, villa construction cost, efive studio.',
    frequency: '5–10 Bookmarks Weekly',
  },
  {
    id: 'profile-submissions',
    category: 'Profile Submission',
    title: 'High-DA Profile Creation — Medium, Quora, Crunchbase, About.me',
    targetPlatform: 'https://medium.com/',
    targetUrl: 'https://www.efivestudio.in/',
    copyTitle: 'Efive Studio — Architecture, Interior Design & Vastu Practice',
    copyText:
      'Efive Studio is a Delhi NCR & Pan-India architecture, interior design, and Vastu practice crafting villas, residences, and commercial spaces. Website: https://www.efivestudio.in/ | Instagram: https://www.instagram.com/efive_studio/ | Store: https://www.efive.store/',
    frequency: 'Weekly batch (2–3 profiles)',
  },
  {
    id: 'classified-ads',
    category: 'Classified',
    title: 'Classified Submission — Locanto, ClickIndia, Quikr / Service Classifieds',
    targetPlatform: 'https://www.locanto.in/',
    targetUrl: 'https://www.efivestudio.in/construction-calculator',
    copyTitle: 'Architecture, Turnkey Villa Interior & Vastu Design in Gurgaon & Noida — Efive Studio',
    copyText:
      'Looking to build or renovate a villa, residence, office, clinic, or cafe in Gurgaon, Noida, or Greater Noida? Efive Studio offers Concept-to-GFC Architecture, Custom Interiors, 81-Pada Vastu Consultation & Turnkey Execution. Check instant budget estimates at https://www.efivestudio.in/construction-calculator or call +91 86900 20072.',
    frequency: 'Weekly',
  },
  {
    id: 'web2-content-submission',
    category: 'Web 2.0 & Content',
    title: 'Web 2.0 & Article Submission — Medium, Blogger, WordPress.com, Tumblr',
    targetPlatform: 'https://www.blogger.com/',
    targetUrl: 'https://www.efivestudio.in/blogs/climate-responsive-villa-planning-india',
    copyTitle: 'How Climate-Responsive Villa Design Reduces Heat & Saves Construction Cost in India',
    copyText:
      'Publish a 450–600 word summary of your Efive Studio blog on Medium/Blogger/WordPress.com covering North/East glazing, brick jali shading, cross-ventilation, and GFC coordination—and add a natural contextual backlink to https://www.efivestudio.in/blogs/climate-responsive-villa-planning-india and https://www.efivestudio.in/construction-calculator.',
    frequency: 'Weekly',
  },
];
