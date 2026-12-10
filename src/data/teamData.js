// =====================================================
// EFIVE STUDIO — teamData.js
// Leadership & Team Profiles for About Us Page
// =====================================================

export const TEAM_STORAGE_KEY = 'efive_studio_team_profiles_v2';

export const DEFAULT_TEAM_MEMBERS = [
  {
    id: 'abhimanyu',
    num: '01',
    name: 'Ar. Abhimanyu',
    initials: 'AA',
    role: 'Founder · Architect & Vastu Consultant',
    department: 'EFive Studio & EFive.Store',
    email: 'abhimanyu@efivestudio.in',
    linkedin: 'https://www.linkedin.com/in/ar-abhimanyu-285158210/',
    storeUrl: 'https://www.efive.store/',
    location: 'India & International',
    bio: 'Meet Ar. Abhimanyu – an accomplished Architect, and Vastu Consultant, the Founder of EFive Studio and EFive.Store.\n\nWith a passion for innovative architecture and contemporary design, he specializes in architectural planning, interior design, space optimization, and Vastu-based design solutions. His approach combines creativity, functionality, and aesthetics to create thoughtfully designed spaces that reflect modern lifestyles and individual aspirations.\n\nWorking across India and international markets, he brings a global design perspective to every project, delivering solutions that balance architectural excellence, practical functionality, and timeless aesthetics.\n\nThrough EFive Studio, he leads architectural and interior design consultancy, while EFive.Store reflects his vision of making modern, functional, and thoughtfully designed furniture accessible to a wider audience.',
    vision: 'His vision is to shape spaces, transform lifestyles, and redefine the way people experience architecture and design.',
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
    bio: 'Meet Rishab Singh — a Software Developer, Technology Freelancer, and Co-Founder of EFIVE.store, driven by a strong passion for innovation and digital product development.\n\nHe independently conceptualized, engineered, and developed the EFIVE Studio digital platform—transforming creative architecture workflows and interactive client tools into a cohesive, modern web experience.\n\nGrounded in Software Development, Full-Stack Engineering, Python Programming, and modern Web Technologies, his technical focus also extends to Data Analytics, Machine Learning, and Deep Learning for intelligent, data-driven applications.\n\nThrough independent freelancing, he builds custom websites, scalable applications, and tailored digital solutions—constantly exploring modern AI tools and innovative engineering approaches to solve real-world problems.',
    vision: 'To build impactful digital products, create meaningful solutions, and continuously grow as a Software Developer and Technology Entrepreneur.',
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
    bio: "Ar. Ajay Kumawat plays a vital role in the design and execution of projects at EFive Studio. With a strong understanding of architectural design and on-site execution, he ensures that every project is translated from concept to reality with precision and quality.\n\nHis contribution to design development, technical coordination, and end-to-end project execution makes him an integral part of the team's success—delivering built spaces anchored in craftsmanship and detail.",
    tags: ['Architectural Design', 'Design Development', 'On-Site Execution', 'Project Coordination'],
    photo: '/team/ar-ajay-kumawat.webp',
    isPlaceholder: false,
  },
  {
    id: 'adarsh',
    num: '04',
    name: 'Ar. Adarsh Singh',
    initials: 'AS',
    role: 'Architecture Intern & Freelancer',
    department: 'EFive Studio · 2D/3D Design & Spatial Concepts',
    email: '',
    linkedin: '',
    storeUrl: '',
    location: 'India',
    bio: 'Ar. Adarsh Singh is an Architecture Intern and Freelance Designer driven by a deep enthusiasm for architectural design, spatial planning, and creative space development at EFive Studio.\n\nActively gaining practical industry experience across architectural commissions and conceptual design development, he also partners independently as a Freelancer delivering customized architectural and spatial solutions.\n\nWith strong focus in space planning, 2D/3D design, interior concepts, and modern architectural trends, he combines creativity, functionality, and precision while continuously mastering emerging design tools.',
    vision: 'To grow into an accomplished architectural professional delivering innovative, sustainable, and aesthetically appealing designs.',
    tags: ['Space Planning', '2D / 3D Design', 'Interior Concepts', 'Sustainable Design'],
    photo: '/team/ar-adarsh-singh.webp',
    isPlaceholder: false,
  },
  {
    id: 'member-3',
    num: '05',
    name: 'Ananya Verma',
    initials: 'AV',
    role: 'Senior Interior Architect',
    department: 'Bespoke Interiors & Styling',
    email: '',
    location: 'Gurgaon · Noida',
    bio: 'Curates tactile material palettes, custom joinery detailing, layered architectural lighting, and turnkey interior styling tailored to every client brief.',
    tags: ['Interior Design', 'Custom Millwork', 'Material Curation'],
    photo: '',
    isPlaceholder: true,
  },
  {
    id: 'member-4',
    num: '06',
    name: 'Arjun Malhotra',
    initials: 'AM',
    role: 'Head of Civil & QC',
    department: 'Turnkey Execution & Engineering',
    email: '',
    location: 'Noida · Greater Noida',
    bio: 'Oversees structural coordination, locked-BOQ site execution, milestone scheduling, and Efive Studio’s 120-point pre-handover quality audit.',
    tags: ['Civil Engineering', 'BOQ & Milestones', '120-Point QC'],
    photo: '',
    isPlaceholder: true,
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
