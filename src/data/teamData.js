// =====================================================
// EFIVE STUDIO — teamData.js
// Leadership & Team Profiles for About Us Page
// =====================================================

export const TEAM_STORAGE_KEY = 'efive_studio_team_profiles_v2';

export const DEFAULT_TEAM_MEMBERS = [
  {
    id: 'abhimanyu',
    num: '01',
    name: 'Abhimanyu Kumar',
    initials: 'AK',
    role: 'Founder · Architect & Vastu Consultant',
    department: 'EFive Studio & EFive.Store',
    email: 'abhimanyu@efivestudio.in',
    linkedin: 'https://www.linkedin.com/in/ar-abhimanyu-285158210/',
    storeUrl: 'https://www.efive.store/',
    location: 'India & International',
    bio: 'Abhimanyu Kumar is an Architect, Vastu Consultant, and the Founder of EFive Studio and EFIVE.store. He specializes in architectural planning, interior design, space optimization, and Vastu-based solutions across India and global markets.\n\nThrough EFive Studio he leads architecture and interior consultancy, while EFIVE.store offers modern, functional furniture for contemporary homes.',
    vision: 'Shaping spaces, transforming lifestyles, and redefining the way people experience architecture and design.',
    tags: ['Architectural Planning', 'Interior Design', 'Space Optimization', 'Vastu Solutions'],
    photo: '/team/ar-abhimanyu.webp',
    isPlaceholder: false,
  },
  {
    id: 'rishabh',
    num: '02',
    name: 'Rishab Singh',
    initials: 'RS',
    role: 'Co-Founder · Software Developer & Freelancer',
    department: 'EFIVE.store & EFIVE Studio Platform',
    email: '',
    linkedin: 'https://www.linkedin.com/in/rishab-singh-9606b2291/',
    storeUrl: 'https://www.efive.store/',
    location: 'India & Global',
    bio: 'Rishab Singh is a Software Developer, Freelancer, and Co-Founder of EFIVE.store. He independently conceptualized and built the EFIVE Studio digital platform across full-stack web technologies and Python.\n\nAlongside freelance web and application development, his work spans data analytics, machine learning, and AI-driven digital products.',
    vision: 'Building impactful digital products and meaningful technology-driven solutions.',
    tags: ['Full-Stack Development', 'Python & Web Tech', 'Data Analytics & ML / DL', 'Freelance Digital Solutions'],
    photo: '/team/rishab-singh.webp',
    isPlaceholder: false,
  },
  {
    id: 'ajay',
    num: '03',
    name: 'Ar. Ajay Kumawat',
    initials: 'AK',
    role: 'Architect · Design & On-Site Execution',
    department: 'EFive Studio · Architecture & Execution',
    email: '',
    linkedin: '',
    storeUrl: '',
    location: 'India',
    bio: 'Ar. Ajay Kumawat oversees architectural design development and on-site project execution at EFive Studio, ensuring every concept is delivered cleanly with precision and quality.',
    tags: ['Architectural Design', 'Design Development', 'On-Site Execution', 'Project Coordination'],
    photo: '/team/ar-ajay-kumawat.webp',
    isPlaceholder: false,
  },
  {
    id: 'adarsh',
    num: '04',
    name: 'Adarsh Singh',
    initials: 'AS',
    role: 'Architecture Intern & Freelancer',
    department: 'EFive Studio · 2D/3D Design & Spatial Concepts',
    email: '',
    linkedin: '',
    storeUrl: '',
    location: 'India',
    bio: 'Adarsh Singh is an Architecture Intern at EFive Studio and a Freelance Designer focused on space planning, 2D/3D concepts, and practical interior design.',
    vision: 'Delivering innovative, sustainable, and thoughtfully crafted architectural designs.',
    tags: ['Space Planning', '2D / 3D Design', 'Interior Concepts', 'Sustainable Design'],
    photo: '/team/ar-adarsh-singh.webp',
    isPlaceholder: false,
  },
];

export const CORE_SPECIALIZATIONS = [
  {
    num: '01',
    icon: 'fa-compass-drafting',
    accent: 'gold',
    title: 'Architectural Design',
    subtitle: 'Form, Structure & Engineering',
    desc: 'Innovative residential villas, commercial spaces, and masterplans balancing contemporary aesthetics with climate-responsive technical precision.',
  },
  {
    num: '02',
    icon: 'fa-couch',
    accent: 'emerald',
    title: 'Interior Design',
    subtitle: 'Bespoke Surfaces & Lighting',
    desc: 'Curated material palettes, custom joinery, layered illumination, and refined furniture compositions tailored to elevate everyday living.',
  },
  {
    num: '03',
    icon: 'fa-border-all',
    accent: 'sky',
    title: 'Space Planning',
    subtitle: 'Intelligent Spatial Flow',
    desc: 'Purposeful zoning, intuitive circulation, and volumetric optimization designed to maximize utility and natural light in every square foot.',
  },
  {
    num: '04',
    icon: 'fa-compass',
    accent: 'amber',
    title: 'Vastu Consultancy',
    subtitle: '81-Pada Spatial Harmony',
    desc: 'Authentic directional alignment and practical remedies seamlessly integrated into modern layouts without compromising architectural beauty.',
  },
];

export const STUDIO_PILLARS = [
  {
    num: '01',
    icon: 'fa-drafting-compass',
    title: 'Design Excellence & Purpose',
    desc: 'Every build begins with purposeful spatial zoning, daylight orientation, and meticulous GFC drawings engineered for lasting elegance.',
  },
  {
    num: '02',
    icon: 'fa-compass',
    title: 'Vastu & Modern Principles',
    desc: 'We unite 81-Pada Vastu alignment with contemporary architectural principles so form, energy, and lifestyle flow together effortlessly.',
  },
  {
    num: '03',
    icon: 'fa-globe',
    title: 'India & International Delivery',
    desc: 'From residential & commercial landmarks across India to global design advisory, transparent planning tools keep every milestone crystal clear.',
  },
];

/**
 * Downscales an uploaded image file to a lightweight Data URL so multiple
 * high-resolution desktop portraits persist cleanly inside localStorage.
 */
export function processUploadedPortrait(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const rawUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
