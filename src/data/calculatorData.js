// =====================================================
// EFIVE STUDIO — calculatorData.js
// Construction Cost & Vastu Consultation Cost Data
// =====================================================

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));

export const formatINRCompact = (amount) => {
  const rounded = Math.round(amount);
  if (rounded >= 10000000) {
    return `₹${(rounded / 10000000).toFixed(2)} Cr`;
  }
  if (rounded >= 100000) {
    return `₹${(rounded / 100000).toFixed(2)} L`;
  }
  return formatINR(rounded);
};

/* ─── CONSTRUCTION COST CALCULATOR DATA ─── */

export const CONSTRUCTION_CITIES = [
  { id: 'gurgaon', label: 'Gurgaon', factor: 1.08, note: 'NCR Prime Hub' },
  { id: 'noida', label: 'Noida', factor: 1.02, note: 'NCR Metro Standard' },
  { id: 'greater-noida', label: 'Greater Noida', factor: 0.98, note: '-2% NCR Expansion Zone' },
  { id: 'delhi', label: 'Delhi', factor: 1.12, note: '+12% Municipal Norms' },
  { id: 'bangalore', label: 'Bangalore', factor: 1.0, note: 'Base Metro Standard' },
  { id: 'mumbai', label: 'Mumbai / MMR', factor: 1.22, note: '+22% Metro & Logistics' },
  { id: 'other', label: 'Tier-2 / Other Cities', factor: 0.9, note: '-10% Regional Labour' },
];

export const CONSTRUCTION_TYPES = [
  {
    id: 'villa',
    label: 'Residential Villa / Home',
    icon: 'fa-home',
    factor: 1.0,
    monthsPerFloor: 3.2,
    desc: 'Independent home, duplex, or modern family residence',
  },
  {
    id: 'bungalow',
    label: 'Luxury Bungalow',
    icon: 'fa-landmark',
    factor: 1.08,
    monthsPerFloor: 3.8,
    desc: 'Double-height volumes, courtyards & deep architectural spans',
  },
  {
    id: 'commercial',
    label: 'Commercial / Office Build',
    icon: 'fa-building',
    factor: 1.12,
    monthsPerFloor: 3.5,
    desc: 'Heavy live-load slabs, fire norms & commercial MEP',
  },
  {
    id: 'hospitality',
    label: 'Resort / Farmhouse',
    icon: 'fa-tree',
    factor: 1.06,
    monthsPerFloor: 3.0,
    desc: 'Weekend estates, guest cottages & outdoor landscape structures',
  },
];

export const FLOOR_OPTIONS = [
  { value: 1, label: 'G', sub: '1 Floor' },
  { value: 2, label: 'G+1', sub: '2 Floors' },
  { value: 3, label: 'G+2', sub: '3 Floors' },
  { value: 4, label: 'G+3', sub: '4 Floors' },
  { value: 5, label: 'G+4', sub: '5 Floors' },
];

export const CONSTRUCTION_TIERS = [
  {
    id: 'standard',
    name: 'Standard',
    tagline: 'Solid Structural Essentials',
    ratePerSqFt: 1850,
    badge: null,
    highlights: [
      'M20/M25 RCC frame with standard Fe-500D steel',
      'AAC block / burnt clay brick masonry & plaster',
      'Vitrified tile flooring (up to ₹65/sq ft) & UPVC windows',
      'Standard CP & sanitaryware (Parryware / Hindware)',
      'Concealed copper wiring & standard modular switches',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Balanced Luxury & Longevity',
    ratePerSqFt: 2350,
    badge: 'Most Chosen',
    highlights: [
      'Ultratech / ACC concrete with Tata Tiscon Fe-550D steel',
      'Double-coat waterproof plaster & Asian Paints Royale finish',
      'Large-format vitrified / granite flooring (up to ₹125/sq ft)',
      'Jaquar / Kohler fixtures & solid teakwood main entrance door',
      '3-phase smart-ready MEP, concealed diverters & parapet coping',
    ],
  },
  {
    id: 'luxury',
    name: 'Luxury Bespoke',
    tagline: 'Signature Architectural Craft',
    ratePerSqFt: 3150,
    badge: 'Flagship',
    highlights: [
      'Architectural cantilevers, double-height slabs & acoustic walls',
      'Imported Italian marble / natural stone flooring (₹280+/sq ft)',
      'Slim-profile thermal-break aluminum / Burma teak fenestration',
      'Grohe / Duravit bathware, concealed cisterns & pressure pump',
      'Home automation conduit, facade cladding & designer lighting prep',
    ],
  },
];

export const INTERIOR_PACKAGES_ADDON = [
  {
    id: 'none',
    label: 'Material / Feature',
    summaryLabel: 'Core Construction Only',
    rate: 0,
    desc: 'Shell, civil, MEP, flooring & paint (Select a tier to add interiors)',
    specs: [
      { feature: 'Plywood' },
      { feature: 'Shutter finish' },
      { feature: 'Laminate thickness' },
      { feature: 'Kitchen counter' },
      { feature: 'Hardware' },
      { feature: 'Wardrobe' },
      { feature: 'Ceiling' },
      { feature: 'Lighting' },
      { feature: 'Wall treatment' },
      { feature: 'Furniture' },
      { feature: 'Smart features' },
    ],
  },
  {
    id: 'foundational',
    label: 'Foundational',
    summaryLabel: '+ Foundational Interiors',
    rate: 850,
    desc: '2D space planning, MEP & material schedule',
    specs: [
      { feature: 'Plywood', value: 'BWR/BWP' },
      { feature: 'Shutter finish', value: 'Laminate' },
      { feature: 'Laminate thickness', value: '0.8mm' },
      { feature: 'Kitchen counter', value: 'Granite' },
      { feature: 'Hardware', value: 'Standard branded' },
      { feature: 'Wardrobe', value: 'Laminate' },
      { feature: 'Ceiling', value: 'Single-level gypsum' },
      { feature: 'Lighting', value: 'Standard LED' },
      { feature: 'Wall treatment', value: 'Paint / Accent' },
      { feature: 'Furniture', value: 'Basic modular' },
      { feature: 'Smart features', value: 'Basic provisions' },
    ],
  },
  {
    id: 'prestige',
    label: 'Prestige',
    summaryLabel: '+ Prestige Interiors',
    rate: 1450,
    desc: 'Full 3D visualization, joinery GFC & supervision',
    specs: [
      { feature: 'Plywood', value: 'Premium BWP' },
      { feature: 'Shutter finish', value: 'Acrylic / Veneer' },
      { feature: 'Laminate thickness', value: '1mm' },
      { feature: 'Kitchen counter', value: 'Quartz' },
      { feature: 'Hardware', value: 'Hettich / Häfele' },
      { feature: 'Wardrobe', value: 'Acrylic / Veneer' },
      { feature: 'Ceiling', value: 'Multi-level gypsum' },
      { feature: 'Lighting', value: 'COB + Profile LED' },
      { feature: 'Wall treatment', value: 'Fluted / Wallpaper' },
      { feature: 'Furniture', value: 'Premium modular' },
      { feature: 'Smart features', value: 'Selected upgrades' },
    ],
  },
  {
    id: 'elite',
    label: 'Elite',
    summaryLabel: '+ Elite Turnkey Interiors',
    rate: 2200,
    desc: 'Complete wardrobes, kitchen, ceiling & decor',
    specs: [
      { feature: 'Plywood', value: 'Premium calibrated BWP' },
      { feature: 'Shutter finish', value: 'PU / Premium Veneer' },
      { feature: 'Laminate thickness', value: 'Premium selected finish' },
      { feature: 'Kitchen counter', value: 'Quartz / Sintered Stone' },
      { feature: 'Hardware', value: 'Blum / Premium Häfele' },
      { feature: 'Wardrobe', value: 'PU / Glass / Veneer' },
      { feature: 'Ceiling', value: 'Designer ceiling' },
      { feature: 'Lighting', value: 'Architectural + Smart Lighting' },
      { feature: 'Wall treatment', value: 'Stone / Veneer / Microcement' },
      { feature: 'Furniture', value: 'Bespoke custom furniture' },
      { feature: 'Smart features', value: 'Smart lighting integration' },
    ],
  },
];

export const CONSTRUCTION_ADDONS = [
  {
    id: 'stilt',
    label: 'Stilt / Basement Parking Level',
    desc: 'Excavation, anti-termite, waterproofing & parking slab (per footprint sq ft)',
    icon: 'fa-car',
    ratePerFootprint: 1350,
  },
  {
    id: 'compound',
    label: 'Compound Wall, Designer Gate & Paving',
    desc: 'Perimeter boundary masonry, MS/wood main gate & driveway pavers',
    icon: 'fa-border-all',
    baseCost: 240000,
  },
  {
    id: 'solar',
    label: 'Solar Rooftop & Rainwater Harvesting',
    desc: '5kW solar-ready roof structure + rainwater recharge pit & filtration',
    icon: 'fa-solar-panel',
    fixedCost: 195000,
  },
  {
    id: 'lift',
    label: 'Home Elevator Shaft & MRL Cabin',
    desc: 'Reinforced lift shaft civil work + 4-passenger residential elevator',
    icon: 'fa-elevator',
    fixedCost: 925000,
  },
];

export const COST_BREAKDOWN_WEIGHTS = [
  { key: 'civil', label: 'Civil Structure, RCC & Masonry', pct: 36, color: '#c8a96e', desc: 'Excavation, foundation, steel, concrete & walls' },
  { key: 'flooring', label: 'Flooring, Stone & Dado Tiling', pct: 14, color: '#e8d5a8', desc: 'Living stones, bathroom tiles & staircase finish' },
  { key: 'mep', label: 'Electrical, Plumbing & MEP', pct: 14, color: '#a8874c', desc: 'Wiring, DB panels, CPVC/SWR pipes & sanitaryware' },
  { key: 'fenestration', label: 'Doors, Windows & Facade', pct: 12, color: '#7d6842', desc: 'Main teak door, windows, glass railings & elevation' },
  { key: 'finishes', label: 'Plaster, Putty, Paint & Waterproofing', pct: 11, color: '#5c5549', desc: 'Exterior texture, interior emulsion & terrace coat' },
  { key: 'design', label: 'Architecture, Structural & QC', pct: 8, color: '#9c968b', desc: 'GFC drawings, 3D elevation & 120-point engineering audit' },
  { key: 'prelim', label: 'Site Mobilization & Contingency', pct: 5, color: '#3b3832', desc: 'Water/power setup, curing & buffer reserve' },
];

export const MATERIAL_RATES_PER_SQFT = [
  { id: 'cement', label: 'Cement', factor: 0.42, unit: 'Bags (50 kg)', icon: 'fa-cubes' },
  { id: 'steel', label: 'TMT Steel', factor: 4.0, unit: 'kg', convertTon: true, icon: 'fa-bars' },
  { id: 'blocks', label: 'Bricks / AAC Blocks', factor: 9.5, unit: 'Units', icon: 'fa-th-large' },
  { id: 'sand', label: 'River / M-Sand', factor: 1.8, unit: 'cu. ft', icon: 'fa-mountain' },
  { id: 'aggregate', label: 'Coarse Aggregate', factor: 1.35, unit: 'cu. ft', icon: 'fa-layer-group' },
  { id: 'paint', label: 'Putty & Paint', factor: 0.18, unit: 'Litres', icon: 'fa-paint-roller' },
];

export const MILESTONE_STAGES = [
  { stage: '01', title: 'Booking, Soil Test & GFC Drawings', pct: 10 },
  { stage: '02', title: 'Excavation, Footing & Plinth Beam', pct: 15 },
  { stage: '03', title: 'Superstructure Columns & Roof Slabs', pct: 25 },
  { stage: '04', title: 'Brickwork, Plaster & Concealed MEP', pct: 20 },
  { stage: '05', title: 'Flooring, Joinery, Doors & Painting', pct: 20 },
  { stage: '06', title: '120-Point QC Audit & Handover', pct: 10 },
];

/* ─── VASTU COST CALCULATOR DATA ─── */

export const VASTU_PROPERTY_TYPES = [
  { id: 'plot-villa', label: 'New Plot / Villa Build', baseFee: 5000, ratePerSqFt: 14, icon: 'fa-home' },
  { id: 'apartment', label: 'Apartment / Flat', baseFee: 5000, ratePerSqFt: 9, icon: 'fa-building' },
  { id: 'bungalow', label: 'Existing Bungalow / Duplex', baseFee: 5000, ratePerSqFt: 12, icon: 'fa-landmark' },
  { id: 'commercial', label: 'Office / Retail Showroom', baseFee: 5000, ratePerSqFt: 15, icon: 'fa-briefcase' },
  { id: 'hospitality', label: 'Resort / Clinic / Hotel', baseFee: 10000, ratePerSqFt: 16, icon: 'fa-hotel' },
];

export const VASTU_SCOPES = [
  {
    id: 'blueprint',
    label: 'Pre-Construction Vastu Architecture Plan',
    multiplier: 1.0,
    timeline: '5–7 Business Days',
    desc: '81-Pada Vastu Purusha Mandala zoning integrated directly into CAD floor plans.',
  },
  {
    id: 'audit-remedy',
    label: 'Existing Space Vastu Audit & Remedies',
    multiplier: 1.18,
    timeline: '7–10 Business Days',
    desc: 'Directional flaw diagnosis, elemental mapping & zero-demolition cure blueprint.',
  },
  {
    id: 'turnkey-vastu',
    label: 'Complete Vastu + Architectural Remodelling',
    multiplier: 1.48,
    timeline: '2–3 Weeks',
    desc: 'Compass verification, revised GFC drawings, structural alignment & supervision.',
  },
];

export const VASTU_MODES = [
  {
    id: 'digital',
    label: 'Digital Floor-Plan & Video Audit',
    visitCost: 0,
    desc: 'Share CAD/PDF plan & compass reading for detailed remote audit',
  },
  {
    id: 'onsite',
    label: 'On-Site Senior Vastu Architect Visit',
    visitCost: 8500,
    desc: 'Physical site compass mapping, energy check & in-person review',
  },
];

export const VASTU_DIRECTIONS = [
  { id: 'N', label: 'North (Uttar)', deity: 'Kuber · Wealth', element: 'Water', scoreImpact: 16, status: 'Auspicious' },
  { id: 'NE', label: 'North-East (Ishanya)', deity: 'Ishaan · Clarity', element: 'Water', scoreImpact: 18, status: 'Most Auspicious' },
  { id: 'E', label: 'East (Purva)', deity: 'Indra · Vitality', element: 'Air / Sun', scoreImpact: 16, status: 'Auspicious' },
  { id: 'SE', label: 'South-East (Agneya)', deity: 'Agni · Energy', element: 'Fire', scoreImpact: 2, status: 'Needs Fire Balance' },
  { id: 'S', label: 'South (Dakshin)', deity: 'Yama · Stability', element: 'Earth / Fire', scoreImpact: -4, status: 'Requires Entrance Cure' },
  { id: 'SW', label: 'South-West (Nairutya)', deity: 'Nairuti · Grounding', element: 'Earth', scoreImpact: -12, status: 'Critical Dosha' },
  { id: 'W', label: 'West (Paschim)', deity: 'Varuna · Gains', element: 'Space', scoreImpact: 8, status: 'Neutral-Good' },
  { id: 'NW', label: 'North-West (Vayavya)', deity: 'Vayu · Movement', element: 'Air', scoreImpact: 6, status: 'Neutral-Good' },
];

export const VASTU_ZONES_SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export const VASTU_ROOM_RULES = [
  {
    id: 'kitchen',
    label: 'Kitchen Placement',
    icon: 'fa-fire',
    ideal: ['SE'],
    good: ['NW'],
    moderate: ['E', 'S'],
    critical: ['NE', 'SW', 'N', 'W'],
    notes: {
      ideal: 'South-East (Agneya) aligns naturally with the Fire element for health & prosperity.',
      good: 'North-West (Vayavya) is an acceptable secondary kitchen zone with warm-tone balancing.',
      moderate: 'East or South kitchen works well when the hob faces East and brass balancing is added.',
      critical: 'Kitchen in Water/Earth zones (especially North-East) creates Fire-Water conflict and needs targeted remedies.',
    },
  },
  {
    id: 'master',
    label: 'Master Bedroom',
    icon: 'fa-bed',
    ideal: ['SW'],
    good: ['S', 'W'],
    moderate: ['NW'],
    critical: ['NE', 'SE', 'N', 'E'],
    notes: {
      ideal: 'South-West (Nairutya) anchors leadership, restful sleep, and long-term stability.',
      good: 'South or West master suites provide steady Earth/Space grounding.',
      moderate: 'North-West brings restless Air energy; earthy bed headboard & grounding tones help.',
      critical: 'Master bedroom in North-East or South-East disturbs rest and creates decision stress.',
    },
  },
  {
    id: 'pooja',
    label: 'Pooja / Meditation Space',
    icon: 'fa-om',
    ideal: ['NE'],
    good: ['N', 'E'],
    moderate: ['NW', 'W'],
    critical: ['S', 'SW', 'SE'],
    notes: {
      ideal: 'North-East (Ishanya) is the purest spiritual and morning sunlight zone.',
      good: 'North or East worship spaces foster calm clarity and positivity.',
      moderate: 'North-West or West requires clutter-free warm lighting and East-facing idols.',
      critical: 'Pooja in South/South-West/South-East clashes with heavy Earth or Fire zones.',
    },
  },
  {
    id: 'toilet',
    label: 'Primary Washroom / Septic',
    icon: 'fa-bath',
    ideal: ['NW', 'W'],
    good: ['S'],
    moderate: ['SE', 'E'],
    critical: ['NE', 'SW', 'N'],
    notes: {
      ideal: 'North-West or West supports safe disposal without disturbing vital morning energy.',
      good: 'South washrooms stay balanced when kept dry, well-ventilated, and lit.',
      moderate: 'South-East / East toilets need copper/sea-salt balancing and exhaust discipline.',
      critical: 'Washroom in North-East or South-West is a severe Vastu dosha requiring energy sealing.',
    },
  },
  {
    id: 'water',
    label: 'Underground Water / Borewell',
    icon: 'fa-water',
    ideal: ['NE', 'N'],
    good: ['E'],
    moderate: ['NW', 'W'],
    critical: ['SW', 'SE', 'S'],
    notes: {
      ideal: 'North-East or North water storage amplifies abundance and thermal cooling.',
      good: 'East underground water supports steady positive flow.',
      moderate: 'West or North-West water reserves are manageable with mild directional balancing.',
      critical: 'Water sump/borewell in South-West or South-East undermines stability & finances.',
    },
  },
];

export const VASTU_REMEDY_LEVELS = [
  {
    id: 'level1',
    label: 'Zero-Demolition Elemental Remedies',
    baseCost: 14500,
    perIssueCost: 5500,
    desc: 'Brass & copper directional strips, pyramid grids, lighting, mirrors & colour therapy.',
  },
  {
    id: 'level2',
    label: 'Interior & Millwork Re-Orientation',
    baseCost: 38000,
    perIssueCost: 16500,
    desc: 'Kitchen hob/sink repositioning, Pooja partition shift, bed direction & storage adjustments.',
  },
  {
    id: 'level3',
    label: 'Structural & Civil Corrections',
    baseCost: 85000,
    perIssueCost: 42000,
    desc: 'Main entrance frame shifting, wall modifications & water/drainage rerouting.',
  },
];

export const VASTU_MANDALA_GRID = [
  { id: 'NW', sanskrit: 'Vayavya', element: 'Air', ideal: 'Guest Room · Garage · Toilet' },
  { id: 'N', sanskrit: 'Uttar · Kuber', element: 'Water', ideal: 'Entrance · Living · Treasury' },
  { id: 'NE', sanskrit: 'Ishanya', element: 'Water', ideal: 'Pooja · Water Sump · Open Lawn' },
  { id: 'W', sanskrit: 'Paschim · Varuna', element: 'Space', ideal: 'Dining · Kids Room · Study' },
  { id: 'CENTER', sanskrit: 'Brahmasthan', element: 'Space (Ether)', ideal: 'Open Courtyard · Uncluttered Core' },
  { id: 'E', sanskrit: 'Purva · Indra', element: 'Air / Sun', ideal: 'Main Entry · Verandah · Living' },
  { id: 'SW', sanskrit: 'Nairutya', element: 'Earth', ideal: 'Master Suite · Heavy Storage' },
  { id: 'S', sanskrit: 'Dakshin · Yama', element: 'Earth / Fire', ideal: 'Bedrooms · Staircase · Utility' },
  { id: 'SE', sanskrit: 'Agneya', element: 'Fire', ideal: 'Kitchen · Electrical Panel' },
];
