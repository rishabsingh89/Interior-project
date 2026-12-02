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

export const STUDIO_PILLARS = [
  {
    num: '01',
    icon: 'fa-drafting-compass',
    title: 'Architectural Clarity',
    desc: 'Every build begins with climate-responsive massing, daylight orientation, and clean GFC documentation before a single brick is laid.',
  },
  {
    num: '02',
    icon: 'fa-compass',
    title: 'Vastu & Spatial Balance',
    desc: 'We weave 81-Pada Vastu Shastra principles naturally into contemporary floor plans without compromising modern form or airflow.',
  },
  {
    num: '03',
    icon: 'fa-code',
    title: 'Transparent Digital Tools',
    desc: 'Real-time Construction and Vastu Cost Calculators give homeowners upfront commercial clarity across Gurgaon, Noida, and Greater Noida.',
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
