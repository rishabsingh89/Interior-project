// =====================================================
// EFIVE STUDIO — teamData.js
// Leadership & Team Profiles for About Us Page
// =====================================================

export const TEAM_STORAGE_KEY = 'efive_studio_team_profiles_v1';

export const DEFAULT_TEAM_MEMBERS = [
  {
    id: 'abhimanyu',
    num: '01',
    name: 'Abhimanyu',
    initials: 'AB',
    role: 'Architect & Founder',
    department: 'Principal Architecture & Vastu',
    email: 'abhimanyu@efivestudio.in',
    location: 'Gurgaon · Noida · Greater Noida',
    bio: 'Leads Efive Studio’s architectural vision, Vastu-aligned spatial masterplanning, and bespoke residential & commercial design direction across Delhi NCR.',
    tags: ['Architecture Design', 'Vastu Masterplanning', 'Luxury Residences'],
    photo: '',
    isPlaceholder: false,
  },
  {
    id: 'rishabh',
    num: '02',
    name: 'Rishabh Singh',
    initials: 'RS',
    role: 'Lead Developer',
    department: 'Technology & Digital Experience',
    email: '',
    location: 'Delhi NCR',
    bio: 'Architects Efive Studio’s digital ecosystem, interactive construction & Vastu cost calculation engines, and modern web experience.',
    tags: ['React Architecture', 'Interactive Calculators', 'UI/UX Engineering'],
    photo: '',
    isPlaceholder: false,
  },
  {
    id: 'member-3',
    num: '03',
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
    num: '04',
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
