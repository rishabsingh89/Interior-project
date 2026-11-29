/* =============================================================
   script.js — Efive Studio
   Interactive UI, Case Studies, Service Modals, Package Selection,
   Legal Pages, and Actionable Inquiry Routing
   ============================================================= */

/* ── 1. PRELOADER ── */
window.addEventListener('load', () => {
  const pre = document.getElementById('preloader');
  if (!pre) return;
  setTimeout(() => pre.classList.add('hidden'), 350);
});

/* ── 2. NAVBAR: scroll glass effect + hamburger ── */
(function () {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const backTop  = document.getElementById('backTop');
  if (!navbar) return;

  let lastY = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 60);

    if (y > 300 && y > lastY + 4) {
      navbar.classList.add('nav-hidden');
    } else if (y < lastY - 4) {
      navbar.classList.remove('nav-hidden');
    }
    lastY = y;

    if (backTop) {
      backTop.classList.toggle('visible', y > 400);
    }
  }, { passive: true });

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      hamburger.classList.toggle('active', open);
      hamburger.setAttribute('aria-expanded', open);
    });
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        hamburger.classList.remove('active');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('click', e => {
      if (!navbar.contains(e.target)) {
        navLinks.classList.remove('open');
        hamburger.classList.remove('active');
        hamburger.setAttribute('aria-expanded', 'false');
      }
    });
  }
})();

/* ── 3. HERO SLIDER ── */
(function () {
  const slides = document.querySelectorAll('.hero-slides .slide');
  const dotsWrap = document.getElementById('slideDots');
  const prevBtn  = document.getElementById('slidePrev');
  const nextBtn  = document.getElementById('slideNext');
  if (!slides.length || !dotsWrap) return;

  let cur = 0, timer;

  slides.forEach((_, i) => {
    const d = document.createElement('button');
    d.className = 'slide-dot' + (i === 0 ? ' active' : '');
    d.setAttribute('aria-label', `Slide ${i + 1}`);
    d.addEventListener('click', () => { goTo(i); resetTimer(); });
    dotsWrap.appendChild(d);
  });

  const dots = dotsWrap.querySelectorAll('.slide-dot');

  function goTo(idx) {
    slides[cur].classList.remove('active');
    dots[cur].classList.remove('active');
    cur = (idx + slides.length) % slides.length;
    slides[cur].classList.add('active');
    dots[cur].classList.add('active');
  }
  function next() { goTo(cur + 1); }
  function prev() { goTo(cur - 1); }
  function resetTimer() {
    clearInterval(timer);
    timer = setInterval(next, 5000);
  }

  if (prevBtn) prevBtn.addEventListener('click', () => { prev(); resetTimer(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { next(); resetTimer(); });

  let touchX = 0;
  const hero = document.getElementById('hero');
  if (hero) {
    hero.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', e => {
      const diff = touchX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); resetTimer(); }
    }, { passive: true });
  }

  resetTimer();
})();

/* ── 4. SCROLL REVEAL ── */
(function () {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => obs.observe(el));
})();

/* ── 5. STAT COUNTER ANIMATION ── */
(function () {
  const counters = document.querySelectorAll('.stat-number[data-target]');
  if (!counters.length) return;

  function animateCount(el) {
    const target = parseInt(el.dataset.target, 10);
    const duration = 1600;
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }
    requestAnimationFrame(step);
  }

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => obs.observe(c));
})();

/* ── 6. BACK TO TOP ── */
(function () {
  const btn = document.getElementById('backTop');
  if (!btn) return;
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

/* ── 7. PROJECT FILTER + VIEW MORE TOGGLE ── */
(function () {
  const btns      = document.querySelectorAll('.filter-btn');
  const cards     = document.querySelectorAll('.project-card');
  const toggleBtn = document.getElementById('toggleAllProjects');
  let showExtra   = false;
  let activeFilter = 'all';

  function applyFilter() {
    cards.forEach(card => {
      const isExtra = card.classList.contains('project-card--extra');
      const catMatch = activeFilter === 'all' || card.dataset.category === activeFilter;
      const shouldShow = catMatch && (!isExtra || showExtra || activeFilter !== 'all');
      card.classList.toggle('hidden', !shouldShow);
    });
  }

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyFilter();
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      showExtra = !showExtra;
      toggleBtn.textContent = showExtra ? 'Show Fewer Projects' : 'View More Projects';
      applyFilter();
    });
  }
})();

/* ── 8. TESTIMONIAL SLIDER ── */
(function () {
  const track    = document.getElementById('testiTrack');
  const prevBtn  = document.getElementById('testiPrev');
  const nextBtn  = document.getElementById('testiNext');
  const dotsWrap = document.getElementById('testiDots');
  if (!track) return;

  const cards = Array.from(track.children);
  let index = 0;

  cards.forEach((_, i) => {
    const d = document.createElement('button');
    d.className = 'testi-dot' + (i === 0 ? ' active' : '');
    d.setAttribute('aria-label', `Review ${i + 1}`);
    d.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(d);
  });

  const dots = dotsWrap.querySelectorAll('.testi-dot');

  function getStep() {
    return window.innerWidth < 768 ? 1 : 2;
  }

  function update() {
    const step = getStep();
    const cardW = track.parentElement.offsetWidth / step;
    track.style.transform = `translateX(-${index * cardW}px)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
  }

  function goTo(i) {
    const max = cards.length - getStep();
    index = Math.max(0, Math.min(i, max));
    update();
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1));
  window.addEventListener('resize', () => { index = 0; update(); }, { passive: true });
  update();
})();

/* ── 9. SHARED MODAL SYSTEM (Case Studies, Services, Legal) ── */
(function () {
  const modal      = document.getElementById('detailModal');
  const modalBody  = document.getElementById('modalBody');
  const modalClose = document.getElementById('modalClose');
  if (!modal || !modalBody) return;

  const PROJECT_DATA = {
    cliffside: {
      tag: 'Residential · Goa',
      title: 'The Cliffside Villa',
      img: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=900&q=80',
      area: '4,200 sq ft',
      timeline: '7 Months',
      scope: 'Turnkey Interiors & Outdoor Deck',
      desc: 'A coastal private residence designed for cross-ventilation, salt-resistant timber joinery, and low-glare architectural lighting.',
      points: [
        'Complete interior architecture, custom teak millwork & stone cladding',
        '100% weather-treated exterior lounge & infinity pool deck finishes',
        'Delivered on locked BOQ with zero schedule slippage'
      ],
      preset: 'Elite (₹2,200/sq ft — Complete Turnkey)'
    },
    bkc: {
      tag: 'Commercial · Mumbai',
      title: 'BKC Corporate Workspace',
      img: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&q=80',
      area: '22,000 sq ft',
      timeline: '16 Weeks',
      scope: 'Design & Turnkey Office Fit-Out',
      desc: 'High-density corporate headquarters featuring acoustic boardrooms, ergonomic workstations for 180+ staff, and a welcoming client lounge.',
      points: [
        'Acoustic baffles & double-glazed executive cabins (STC 45+)',
        'Integrated MEP, access control, and human-centric LED lighting',
        'Completed in 16 weeks with weekend/night shift site coordination'
      ],
      preset: 'Commercial Workplace Design & Build'
    },
    coorg: {
      tag: 'Hospitality · Coorg',
      title: 'Green Valley Eco Retreat',
      img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900&q=80',
      area: '14 Cottages · 2 Acres',
      timeline: '10 Months',
      scope: 'Masterplan & Cottage Interiors',
      desc: 'A hillside eco-retreat built around existing coffee plantation trees using locally sourced laterite, reclaimed teak, and breathable lime plaster.',
      points: [
        'Low-impact cottage siting preserving 90% of existing mature trees',
        'Durable, moisture-resistant finishes tailored for monsoon climates',
        'Central dining pavilion, spa suites, and pathway lighting design'
      ],
      preset: 'Resort / Hospitality Planning'
    },
    pune: {
      tag: 'Residential · Pune',
      title: 'Koregaon Park Bungalow',
      img: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=900&q=80',
      area: '6,500 sq ft',
      timeline: '8 Months',
      scope: 'Structural Retrofit & Interiors',
      desc: 'Adaptive renovation of a 1980s family bungalow, opening up load-bearing partitions to bring natural daylight into a central courtyard.',
      points: [
        'Full plumbing, electrical, and waterproofing overhaul',
        'Bespoke Italian marble flooring & custom brass hardware',
        'Dedicated home office and landscaped courtyard seating'
      ],
      preset: 'Elite (₹2,200/sq ft — Complete Turnkey)'
    },
    aromas: {
      tag: 'Commercial · New Delhi',
      title: 'Aromas Bistro & Bar',
      img: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=900&q=80',
      area: '3,800 sq ft',
      timeline: '12 Weeks',
      scope: 'F&B Interiors & Kitchen MEP',
      desc: 'An intimate 90-cover dining room pairing warm fluted oak, textured stucco walls, and dimmable mood lighting for day-to-night transitions.',
      points: [
        'Back-of-house commercial kitchen HVAC & fire-compliance coordination',
        'Custom banquette seating and acoustic ceiling treatment',
        'Fast-track 12-week fit-out to meet launch deadline'
      ],
      preset: 'Commercial Workplace Design & Build'
    },
    jaipur: {
      tag: 'Hospitality · Jaipur',
      title: 'Haveli Boutique Suites',
      img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900&q=80',
      area: '18 Suites',
      timeline: '9 Months',
      scope: 'Heritage Restoration & Styling',
      desc: 'Contemporary hospitality comfort layered respectfully inside a sandstone heritage property, featuring custom block-print textiles and carved arches.',
      points: [
        '18 individually detailed suites with modern concealed MEP',
        'Locally crafted sandstone jaali & lime-wash wall finishes',
        'Rooftop sunset lounge and courtyard plunge pool'
      ],
      preset: 'Resort / Hospitality Planning'
    },
    bangalore: {
      tag: 'Residential · Bangalore',
      title: 'Indiranagar Penthouse',
      img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900&q=80',
      area: '3,400 sq ft',
      timeline: '5 Months',
      scope: 'Prestige Design + Supervision',
      desc: 'A quiet, minimalist duplex penthouse with floor-to-ceiling glazing, concealed storage walls, and a landscaped terrace deck.',
      points: [
        'Modular + custom veneer kitchen with integrated appliances',
        'Automated scene-based lighting & acoustic home theatre',
        'Completed in 5 months with weekly client walkthroughs'
      ],
      preset: 'Prestige (₹1,450/sq ft — Design, 3D & Supervision)'
    },
    hyderabad: {
      tag: 'Commercial · Hyderabad',
      title: 'HITEC FinTech Studio',
      img: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?w=900&q=80',
      area: '11,500 sq ft',
      timeline: '14 Weeks',
      scope: 'Turnkey Workspace Build',
      desc: 'Agile tech studio designed with modular collaboration pods, quiet focus booths, and a town-hall cafeteria.',
      points: [
        '110 workstations + 6 acoustic focus booths',
        'Structured IT cabling & server room precision cooling',
        'Zero change-order variance against initial BOQ'
      ],
      preset: 'Commercial Workplace Design & Build'
    },
    udaipur: {
      tag: 'Hospitality · Udaipur',
      title: 'Lakeside Wellness Retreat',
      img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=900&q=80',
      area: '12 Keys',
      timeline: '8 Months',
      scope: 'Architecture & Interior Styling',
      desc: 'Serene lakeside suites crafted with Udaipur green marble, natural linen, and private sit-outs overlooking the water.',
      points: [
        'Passive cooling orientation & shaded colonnades',
        'Ayurvedic spa wing with hydrotherapy suites',
        'Custom local stone & brass architectural hardware'
      ],
      preset: 'Resort / Hospitality Planning'
    }
  };

  const SERVICE_DATA = {
    architecture: {
      tag: 'Service Scope',
      title: 'Architecture Design',
      area: 'Custom Fee / sq ft',
      timeline: '6–10 Weeks Design',
      scope: 'Concept to GFC',
      desc: 'Comprehensive architectural design for independent villas, farmhouses, commercial buildings, and hospitality resorts.',
      points: [
        'Site analysis, sun-path/wind orientation & Vastu-aligned zoning',
        'Sanction drawings, 3D massing & facade elevation studies',
        'Good-for-Construction (GFC) architectural & structural coordination',
        'Periodic architectural site inspections during construction'
      ],
      preset: 'Architecture Design (Custom Quote)'
    },
    interiors: {
      tag: 'Service Scope',
      title: 'Interior Design & Documentation',
      area: '₹850 – ₹1,450 / sq ft',
      timeline: '4–8 Weeks Design',
      scope: 'Design + BOQ',
      desc: 'Detailed interior planning and technical documentation ready for accurate contractor bidding and execution.',
      points: [
        'Furniture layout, false ceiling, electrical & plumbing drawings',
        'Custom wardrobe, kitchen & joinery GFC detail sheets',
        'Material, veneer, stone, tile & sanitaryware selection schedules',
        'Itemized Bill of Quantities (BOQ) for transparent budgeting'
      ],
      preset: 'Prestige (₹1,450/sq ft — Design, 3D & Supervision)'
    },
    turnkey: {
      tag: 'Service Scope',
      title: 'Turnkey Execution',
      area: '₹2,200+ / sq ft',
      timeline: '12–28 Weeks Build',
      scope: 'Single-Point Delivery',
      desc: 'Complete end-to-end execution where Efive Studio manages materials, skilled labour, site engineering, and final handover.',
      points: [
        'Dedicated site engineer & weekly photo/video progress updates',
        'Milestone-linked payment schedule tied to completed work',
        '120-point quality & snag inspection prior to handover',
        '1-year post-handover workmanship warranty'
      ],
      preset: 'Elite (₹2,200/sq ft — Complete Turnkey)'
    },
    visualization: {
      tag: 'Service Scope',
      title: '3D Visualization & Walkthroughs',
      area: 'Per View / Project',
      timeline: '2–3 Weeks',
      scope: 'CGI & VR Ready',
      desc: 'Photorealistic 3D renders and architectural walkthroughs for homeowners, developers, and hospitality launches.',
      points: [
        'High-resolution interior & exterior daylight/night renders',
        'Accurate material, lighting & furniture scale representation',
        '2 rounds of revisions included before final sign-off'
      ],
      preset: '3D Visualization Only'
    },
    hospitality: {
      tag: 'Service Scope',
      title: 'Resort & Hospitality Design',
      area: 'Custom Project Quote',
      timeline: '3–12 Months',
      scope: 'Masterplan + Interiors',
      desc: 'End-to-end spatial planning and interior design for eco-resorts, boutique hotels, villas, and restaurants.',
      points: [
        'Site masterplanning, cottage clustering & landscape integration',
        'Guest-room prototypes, F&B concepts & back-of-house flow',
        'Durable, commercial-grade material specifications'
      ],
      preset: 'Resort / Hospitality Planning'
    },
    commercial: {
      tag: 'Service Scope',
      title: 'Commercial Workplaces',
      area: 'Custom / Turnkey',
      timeline: '10–18 Weeks',
      scope: 'Office & Retail',
      desc: 'Ergonomic, brand-aligned offices, studios, and retail spaces engineered for fast-track corporate timelines.',
      points: [
        'Workstation density planning, acoustics & meeting room AV prep',
        'HVAC, fire-safety & IT infrastructure coordination',
        'Locked BOQ & strict handover timeline commitments'
      ],
      preset: 'Commercial Workplace Design & Build'
    }
  };

  const LEGAL_DATA = {
    privacy: {
      tag: 'Legal · Efive Studio',
      title: 'Privacy Policy',
      desc: 'Efive Studio respects your privacy. Information submitted through our discovery form (name, phone number, email address, city, and project brief) is used solely to evaluate your project inquiry and schedule consultations.',
      points: [
        'We do not sell, rent, or share client contact details with third-party marketers.',
        'Floor plans and architectural briefs shared during consultation are treated as confidential.',
        'To request deletion of your inquiry data, write to hello@efivestudio.in.'
      ]
    },
    terms: {
      tag: 'Legal · Efive Studio',
      title: 'Terms of Service',
      desc: 'All pricing displayed on this website (Foundational, Prestige, and Elite packages) is indicative for standard interior scopes. Final project commercials are governed by a mutually signed Design & Execution Agreement and itemized BOQ.',
      points: [
        'Indicative per sq ft rates exclude 18% GST, civil/structural additions, and loose appliances unless specified.',
        'Timelines commence upon receipt of advance milestone payment and approved GFC drawings.',
        '1-year workmanship warranty covers installation defects under normal residential/commercial use.'
      ]
    },
    sitemap: {
      tag: 'Navigation · Efive Studio',
      title: 'Website Sitemap',
      desc: 'Quickly jump to any section of the Efive Studio website:',
      links: [
        { label: 'Home & Showcase', href: '#hero' },
        { label: 'About Efive Studio', href: '#about' },
        { label: 'Core Services', href: '#services' },
        { label: 'Featured Projects & Case Studies', href: '#projects' },
        { label: '5-Step Process', href: '#process' },
        { label: 'Interior Packages & Pricing', href: '#pricing' },
        { label: 'Client Reviews', href: '#testimonials' },
        { label: 'Start a Project / Contact', href: '#contact' }
      ]
    }
  };

  function openModal(html) {
    modalBody.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  function selectPackageAndScroll(presetLabel) {
    closeModal();
    const select = document.getElementById('projectType');
    const banner = document.getElementById('selectedPlanBanner');
    const bannerText = document.getElementById('selectedPlanText');
    if (select && presetLabel) {
      for (const opt of select.options) {
        if (opt.text === presetLabel || opt.value === presetLabel) {
          select.value = opt.value || opt.text;
          break;
        }
      }
    }
    if (banner && bannerText && presetLabel) {
      bannerText.textContent = presetLabel;
      banner.classList.remove('hidden');
    }
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  }

  // Project case study buttons
  document.querySelectorAll('.project-detail-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const p = PROJECT_DATA[btn.dataset.project];
      if (!p) return;
      openModal(`
        <span class="modal-eyebrow">${p.tag}</span>
        <h3 id="modalTitle" class="modal-title">${p.title}</h3>
        <img class="modal-img" src="${p.img}" alt="${p.title}" />
        <div class="modal-meta-grid">
          <div><strong>Scale</strong><span>${p.area}</span></div>
          <div><strong>Timeline</strong><span>${p.timeline}</span></div>
          <div><strong>Scope</strong><span>${p.scope}</span></div>
        </div>
        <p class="modal-desc">${p.desc}</p>
        <ul class="modal-list">
          ${p.points.map(pt => `<li><i class="fa fa-check"></i> ${pt}</li>`).join('')}
        </ul>
        <button type="button" class="btn btn-dark btn-full" id="modalCtaBtn">Inquire About a Similar Project <i class="fa fa-arrow-right"></i></button>
      `);
      document.getElementById('modalCtaBtn')?.addEventListener('click', () => selectPackageAndScroll(p.preset));
    });
  });

  // Service scope buttons
  document.querySelectorAll('.service-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const s = SERVICE_DATA[btn.dataset.service];
      if (!s) return;
      openModal(`
        <span class="modal-eyebrow">${s.tag}</span>
        <h3 id="modalTitle" class="modal-title">${s.title}</h3>
        <div class="modal-meta-grid">
          <div><strong>Indicative Cost</strong><span>${s.area}</span></div>
          <div><strong>Typical Duration</strong><span>${s.timeline}</span></div>
          <div><strong>Deliverable</strong><span>${s.scope}</span></div>
        </div>
        <p class="modal-desc">${s.desc}</p>
        <ul class="modal-list">
          ${s.points.map(pt => `<li><i class="fa fa-check"></i> ${pt}</li>`).join('')}
        </ul>
        <button type="button" class="btn btn-dark btn-full" id="modalCtaBtn">Request Quote for ${s.title} <i class="fa fa-arrow-right"></i></button>
      `);
      document.getElementById('modalCtaBtn')?.addEventListener('click', () => selectPackageAndScroll(s.preset));
    });
  });

  // Legal & Sitemap buttons
  document.querySelectorAll('.legal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const l = LEGAL_DATA[btn.dataset.legal];
      if (!l) return;
      const listHtml = l.points
        ? `<ul class="modal-list">${l.points.map(pt => `<li><i class="fa fa-check"></i> ${pt}</li>`).join('')}</ul>`
        : `<ul class="modal-list">${l.links.map(lk => `<li><i class="fa fa-arrow-right"></i> <a href="${lk.href}" class="sitemap-link">${lk.label}</a></li>`).join('')}</ul>`;
      openModal(`
        <span class="modal-eyebrow">${l.tag}</span>
        <h3 id="modalTitle" class="modal-title">${l.title}</h3>
        <p class="modal-desc">${l.desc}</p>
        ${listHtml}
      `);
      modalBody.querySelectorAll('.sitemap-link').forEach(a => {
        a.addEventListener('click', () => closeModal());
      });
    });
  });

  // Pricing "Select Package" buttons
  document.querySelectorAll('.select-package-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectPackageAndScroll(btn.dataset.package);
    });
  });

  // Clear selected plan banner
  document.getElementById('clearSelectedPlan')?.addEventListener('click', () => {
    document.getElementById('selectedPlanBanner')?.classList.add('hidden');
    const select = document.getElementById('projectType');
    if (select) select.value = '';
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
})();

/* ── 10. CONTACT FORM — ACTIONABLE WHATSAPP & EMAIL ROUTING ── */
(function () {
  const form        = document.getElementById('contactForm');
  const successBox  = document.getElementById('formSuccess');
  const summaryText = document.getElementById('formSummaryText');
  const waLink      = document.getElementById('sendWhatsappLink');
  const mailLink    = document.getElementById('sendEmailLink');
  const resetBtn    = document.getElementById('resetFormBtn');
  if (!form || !successBox) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name     = document.getElementById('clientName')?.value.trim() || '';
    const phone    = document.getElementById('clientPhone')?.value.trim() || '';
    const email    = document.getElementById('clientEmail')?.value.trim() || '';
    const budget   = document.getElementById('projectBudget')?.value || 'Not specified';
    const timeline = document.getElementById('startTimeline')?.value || 'Not specified';
    const kind     = document.getElementById('projectKind')?.value.trim() || 'Not specified';
    const city     = document.getElementById('clientCity')?.value.trim() || 'Not specified';
    const type     = document.getElementById('projectType')?.value || 'General Enquiry';
    const brief    = document.getElementById('projectBrief')?.value.trim() || 'Not specified';
    const source   = document.getElementById('referralSource')?.value || 'Not specified';

    const message =
      `Hello Efive Studio,%0A%0A` +
      `Name: ${encodeURIComponent(name)}%0A` +
      `Phone: +91 ${encodeURIComponent(phone)}%0A` +
      `Email: ${encodeURIComponent(email)}%0A` +
      `Estimated Budget: ${encodeURIComponent(budget)}%0A` +
      `Start Timeline: ${encodeURIComponent(timeline)}%0A` +
      `Project Type: ${encodeURIComponent(kind)}%0A` +
      `Site Location & Area: ${encodeURIComponent(city)}%0A` +
      `Service / Package: ${encodeURIComponent(type)}%0A` +
      `Vision / Brief: ${encodeURIComponent(brief)}%0A` +
      `Heard About Us: ${encodeURIComponent(source)}`;

    if (waLink) waLink.href = `https://wa.me/918690020072?text=${message}`;
    if (mailLink) {
      mailLink.href = `mailto:hello@efivestudio.in?subject=${encodeURIComponent('Project Enquiry — ' + type)}&body=${message}`;
    }
    if (summaryText) {
      summaryText.textContent = `Thank you, ${name}. Your enquiry for "${type}" (${budget}) is ready — send it directly via WhatsApp or Email below:`;
    }

    form.classList.add('hidden');
    successBox.classList.add('active');
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      document.getElementById('selectedPlanBanner')?.classList.add('hidden');
      successBox.classList.remove('active');
      form.classList.remove('hidden');
    });
  }
})();

/* ── 11. ACTIVE NAV LINK ON SCROLL ── */
(function () {
  const sections = document.querySelectorAll('section[id]');
  const links    = document.querySelectorAll('.nav-links a[href^="#"]');
  if (!sections.length) return;

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(a => {
          a.classList.toggle('nav-active', a.getAttribute('href') === '#' + entry.target.id);
        });
      }
    });
  }, { threshold: 0.35 });

  sections.forEach(s => obs.observe(s));
})();
