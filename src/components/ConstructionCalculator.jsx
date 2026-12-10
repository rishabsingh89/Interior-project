import { useState, useMemo } from 'react';
import {
  CONSTRUCTION_CITIES,
  CONSTRUCTION_TYPES,
  FLOOR_OPTIONS,
  CONSTRUCTION_TIERS,
  INTERIOR_PACKAGES_ADDON,
  CONSTRUCTION_ADDONS,
  COST_BREAKDOWN_WEIGHTS,
  MATERIAL_RATES_PER_SQFT,
  MILESTONE_STAGES,
  formatINR,
  formatINRCompact,
} from '../data/calculatorData';

export default function ConstructionCalculator({ onBackHome, onSwitchPage, onProceedToEnquiry }) {
  const [cityId, setCityId] = useState('gurgaon');
  const [typeId, setTypeId] = useState('villa');
  const [areaPerFloor, setAreaPerFloor] = useState(1400);
  const [floors, setFloors] = useState(2);
  const [tierId, setTierId] = useState('premium');
  const [interiorId, setInteriorId] = useState('none');
  const [selectedAddons, setSelectedAddons] = useState(['solar']);
  const [activeTab, setActiveTab] = useState('breakdown');

  const safeAreaPerFloor = Math.max(300, Math.min(25000, Number(areaPerFloor) || 300));
  const totalBuiltUpSqFt = safeAreaPerFloor * floors;

  const city = CONSTRUCTION_CITIES.find((c) => c.id === cityId) || CONSTRUCTION_CITIES[0];
  const projectType = CONSTRUCTION_TYPES.find((t) => t.id === typeId) || CONSTRUCTION_TYPES[0];
  const tier = CONSTRUCTION_TIERS.find((t) => t.id === tierId) || CONSTRUCTION_TIERS[1];
  const interiorPkg = INTERIOR_PACKAGES_ADDON.find((p) => p.id === interiorId) || INTERIOR_PACKAGES_ADDON[0];

  const toggleAddon = (id) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const calculation = useMemo(() => {
    const combinedFactor = city.factor * projectType.factor;
    const adjustedCoreRate = Math.round(tier.ratePerSqFt * combinedFactor);
    const coreConstructionCost = totalBuiltUpSqFt * adjustedCoreRate;

    const interiorCost = totalBuiltUpSqFt * interiorPkg.rate;

    const addonItems = CONSTRUCTION_ADDONS.filter((a) => selectedAddons.includes(a.id)).map((addon) => {
      let cost = 0;
      if (addon.ratePerFootprint) {
        cost = Math.round(safeAreaPerFloor * addon.ratePerFootprint * city.factor);
      } else if (addon.baseCost) {
        cost = Math.round(addon.baseCost * (0.75 + safeAreaPerFloor / 4000) * city.factor);
      } else if (addon.fixedCost) {
        cost = addon.fixedCost;
      }
      return { ...addon, calculatedCost: cost };
    });

    const addonsTotal = addonItems.reduce((sum, item) => sum + item.calculatedCost, 0);
    const grandTotal = coreConstructionCost + interiorCost + addonsTotal;
    const effectiveRate = Math.round(grandTotal / totalBuiltUpSqFt);

    const minMonths = Math.max(6, Math.round(floors * projectType.monthsPerFloor + (interiorPkg.rate > 0 ? 2 : 0)));
    const maxMonths = minMonths + 3;

    const breakdown = COST_BREAKDOWN_WEIGHTS.map((item) => ({
      ...item,
      amount: Math.round((coreConstructionCost * item.pct) / 100),
    }));

    const materials = MATERIAL_RATES_PER_SQFT.map((m) => {
      const rawQty = totalBuiltUpSqFt * m.factor;
      if (m.convertTon) {
        const tons = (rawQty / 1000).toFixed(2);
        return {
          ...m,
          display: `${tons} MT (${Math.round(rawQty).toLocaleString('en-IN')} kg)`,
        };
      }
      return {
        ...m,
        display: `${Math.round(rawQty).toLocaleString('en-IN')} ${m.unit}`,
      };
    });

    const milestones = MILESTONE_STAGES.map((m) => ({
      ...m,
      amount: Math.round((grandTotal * m.pct) / 100),
    }));

    return {
      adjustedCoreRate,
      coreConstructionCost,
      interiorCost,
      addonItems,
      addonsTotal,
      grandTotal,
      effectiveRate,
      minMonths,
      maxMonths,
      breakdown,
      materials,
      milestones,
    };
  }, [city, projectType, tier, interiorPkg, selectedAddons, safeAreaPerFloor, floors, totalBuiltUpSqFt]);

  const mapBudgetOption = (total) => {
    if (total <= 3500000) return '₹15 Lakhs – ₹35 Lakhs';
    if (total <= 7500000) return '₹35 Lakhs – ₹75 Lakhs';
    if (total <= 15000000) return '₹75 Lakhs – ₹1.5 Crore';
    return '₹1.5 Crore+';
  };

  const handleEnquireWithEstimate = () => {
    const addonNames = calculation.addonItems.map((a) => a.label).join(', ') || 'None';
    const floorLabel = FLOOR_OPTIONS.find((f) => f.value === floors)?.label || `${floors} Floors`;
    const serviceChoice =
      interiorPkg.id === 'elite'
        ? 'Elite (₹2,200/sq ft — Complete Turnkey)'
        : interiorPkg.id === 'prestige'
        ? 'Prestige (₹1,450/sq ft — Design, 3D & Supervision)'
        : interiorPkg.id === 'foundational'
        ? 'Foundational (₹850/sq ft — Design & Drawings)'
        : 'Construction Cost Consultation';

    onProceedToEnquiry({
      bannerLabel: `Construction Cost Estimate — ${formatINRCompact(calculation.grandTotal)}`,
      service: serviceChoice,
      budget: mapBudgetOption(calculation.grandTotal),
      kind: `${projectType.label} (${floorLabel}, ${totalBuiltUpSqFt.toLocaleString('en-IN')} sq ft)`,
      city: `${city.label} — ${totalBuiltUpSqFt.toLocaleString('en-IN')} sq ft built-up`,
      brief:
        `Construction Cost Calculator Summary:\n` +
        `• City / Region: ${city.label} (${city.note})\n` +
        `• Building Type: ${projectType.label}\n` +
        `• Footprint & Floors: ${safeAreaPerFloor.toLocaleString('en-IN')} sq ft × ${floors} (${floorLabel}) = ${totalBuiltUpSqFt.toLocaleString('en-IN')} sq ft total\n` +
        `• Construction Tier: ${tier.name} (${formatINR(calculation.adjustedCoreRate)}/sq ft)\n` +
        `• Interior Package: ${interiorPkg.summaryLabel || interiorPkg.label}\n` +
        `• Add-ons: ${addonNames}\n` +
        `• Estimated Total Budget: ${formatINR(calculation.grandTotal)} (~${formatINR(calculation.effectiveRate)}/sq ft)`,
    });
  };

  const whatsappShareUrl = useMemo(() => {
    const floorLabel = FLOOR_OPTIONS.find((f) => f.value === floors)?.label || `${floors} Floors`;
    const msg =
      `Hello Efive Studio, I calculated my Construction Cost estimate on your website:%0A%0A` +
      `• City: ${encodeURIComponent(city.label)}%0A` +
      `• Project Type: ${encodeURIComponent(projectType.label)}%0A` +
      `• Built-up Area: ${totalBuiltUpSqFt.toLocaleString('en-IN')} sq ft (${floorLabel})%0A` +
      `• Specification Tier: ${encodeURIComponent(tier.name)}%0A` +
      `• Interiors: ${encodeURIComponent(interiorPkg.summaryLabel || interiorPkg.label)}%0A` +
      `• Total Estimate: ${encodeURIComponent(formatINR(calculation.grandTotal))} (${encodeURIComponent(formatINRCompact(calculation.grandTotal))})%0A` +
      `• Timeline: ${calculation.minMonths}–${calculation.maxMonths} Months%0A%0A` +
      `Please share a detailed BOQ consultation.`;
    return `https://wa.me/918690020072?text=${msg}`;
  }, [city, projectType, totalBuiltUpSqFt, floors, tier, interiorPkg, calculation]);

  return (
    <div className="calc-page">
      {/* ─── DARK EDITORIAL HERO HEADER ─── */}
      <section className="calc-hero">
        <div className="calc-hero-bg" />
        <div className="container calc-hero-inner">
          <div className="calc-top-bar">
            <button type="button" className="calc-back-btn" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Efive Studio
            </button>

            <div className="calc-switcher" role="tablist" aria-label="Calculator Switcher">
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="calc-switch-btn active"
              >
                <i className="fa fa-calculator" /> Construction Cost
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                className="calc-switch-btn"
                onClick={() => onSwitchPage('vastu-calculator')}
              >
                <i className="fa fa-compass" /> Vastu Cost
              </button>
            </div>
          </div>

          <div className="calc-hero-copy">
            <span className="section-label light">Engineering &amp; BOQ Intelligence</span>
            <h1 className="calc-hero-title">
              Construction <em>Cost Calculator</em>
            </h1>
            <p className="calc-hero-sub">
              Configure your plot footprint, number of floors, city benchmarks, and architectural finish tier to receive an
              instant BOQ cost breakdown, material quantities, and milestone payment schedule.
            </p>
          </div>
        </div>
      </section>

      {/* ─── MAIN WORKSPACE ─── */}
      <section className="calc-workspace-wrap">
        <div className="container calc-workspace">
          {/* LEFT: CONFIGURATOR */}
          <div className="calc-config-col">
            {/* Step 1: City */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">01</span>
                <div>
                  <h3>Site City / Region</h3>
                  <p>Regional labour, aggregate &amp; municipal compliance multiplier</p>
                </div>
              </div>
              <div className="calc-city-grid">
                {CONSTRUCTION_CITIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`calc-chip ${cityId === c.id ? 'active' : ''}`}
                    onClick={() => setCityId(c.id)}
                  >
                    <strong>{c.label}</strong>
                    <span>{c.note}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Project Type */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">02</span>
                <div>
                  <h3>Building Typology</h3>
                  <p>Structural loading, span depth &amp; MEP complexity</p>
                </div>
              </div>
              <div className="calc-type-grid">
                {CONSTRUCTION_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`calc-select-card ${typeId === t.id ? 'active' : ''}`}
                    onClick={() => setTypeId(t.id)}
                  >
                    <div className="calc-card-icon">
                      <i className={`fa ${t.icon}`} />
                    </div>
                    <div className="calc-card-info">
                      <strong>{t.label}</strong>
                      <span>{t.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Area & Floors */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">03</span>
                <div>
                  <h3>Built-Up Area &amp; Floors</h3>
                  <p>Adjust per-floor slab area and total storeys</p>
                </div>
              </div>

              <div className="calc-area-control">
                <div className="calc-area-top">
                  <label htmlFor="areaPerFloorInput">Built-up Area per Floor (sq ft)</label>
                  <div className="calc-number-box">
                    <input
                      id="areaPerFloorInput"
                      type="number"
                      min="300"
                      max="25000"
                      step="50"
                      value={areaPerFloor}
                      onChange={(e) => setAreaPerFloor(e.target.value)}
                    />
                    <span>sq ft</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="400"
                  max="6000"
                  step="50"
                  value={Math.min(6000, Math.max(400, safeAreaPerFloor))}
                  onChange={(e) => setAreaPerFloor(Number(e.target.value))}
                  className="calc-slider"
                  aria-label="Built-up Area per Floor slider"
                />
                <div className="calc-slider-marks">
                  <span>400 sq ft</span>
                  <span>2,000 sq ft</span>
                  <span>4,000 sq ft</span>
                  <span>6,000+ sq ft</span>
                </div>
              </div>

              <div className="calc-floors-wrap">
                <span className="calc-sub-label">Number of Floors</span>
                <div className="calc-floor-pills">
                  {FLOOR_OPTIONS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      className={`calc-floor-btn ${floors === f.value ? 'active' : ''}`}
                      onClick={() => setFloors(f.value)}
                    >
                      <strong>{f.label}</strong>
                      <span>{f.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="calc-area-summary-strip">
                <div>
                  <span>Total Construction Area</span>
                  <strong>{totalBuiltUpSqFt.toLocaleString('en-IN')} sq ft</strong>
                </div>
                <div>
                  <span>City-Adjusted Civil Rate</span>
                  <strong>{formatINR(calculation.adjustedCoreRate)} / sq ft</strong>
                </div>
              </div>
            </div>

            {/* Step 4: Construction Specification Tier */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">04</span>
                <div>
                  <h3>Construction Quality Tier</h3>
                  <p>Select structural brands, stone grade &amp; architectural specifications</p>
                </div>
              </div>
              <div className="calc-tier-grid">
                {CONSTRUCTION_TIERS.map((t) => {
                  const cityRate = Math.round(t.ratePerSqFt * city.factor * projectType.factor);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`calc-tier-card ${tierId === t.id ? 'active' : ''}`}
                      onClick={() => setTierId(t.id)}
                    >
                      {t.badge && <span className="calc-tier-badge">{t.badge}</span>}
                      <div className="calc-tier-head">
                        <h4>{t.name}</h4>
                        <span className="calc-tier-tag">{t.tagline}</span>
                      </div>
                      <div className="calc-tier-price">
                        {formatINR(cityRate)} <span>/ sq ft</span>
                      </div>
                      <ul className="calc-tier-list">
                        {t.highlights.map((h) => (
                          <li key={h}><i className="fa fa-check" /> {h}</li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 5: Interior Integration */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">05</span>
                <div>
                  <h3>Interior Execution Add-On (Optional)</h3>
                  <p>Combine Efive Studio&apos;s bespoke interiors with your civil build</p>
                </div>
              </div>
              <div className="calc-interior-grid">
                {INTERIOR_PACKAGES_ADDON.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    className={`calc-select-card calc-interior-card ${interiorId === pkg.id ? 'active' : ''}`}
                    onClick={() => setInteriorId(pkg.id)}
                  >
                    <div className="calc-card-info">
                      <div className="calc-interior-top">
                        <strong>{pkg.label}</strong>
                        <span className="calc-rate-pill">
                          {pkg.rate === 0 ? 'Core Civil · ₹0' : `+₹${pkg.rate.toLocaleString('en-IN')}/sq ft`}
                        </span>
                      </div>
                      <span className="calc-interior-desc">{pkg.desc}</span>
                      {Array.isArray(pkg.specs) && pkg.specs.length > 0 && (
                        <ul className="calc-interior-specs">
                          {pkg.specs.map((spec) => (
                            <li key={spec.feature} className={spec.value ? '' : 'is-feature-only'}>
                              <i className="fa fa-check" aria-hidden="true" />
                              <span className="calc-spec-text">
                                <span className="calc-spec-key">{spec.feature}</span>
                                {spec.value ? (
                                  <>
                                    <span className="calc-spec-sep">: </span>
                                    <b className="calc-spec-val">{spec.value}</b>
                                  </>
                                ) : null}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </button>
                ))}
              </div>
              <p className="calc-interior-note">
                Brands are indicative specifications, not mandatory inclusions in every project.
              </p>
            </div>

            {/* Step 6: Site & Structural Add-Ons */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">06</span>
                <div>
                  <h3>Site &amp; Engineering Add-Ons</h3>
                  <p>Include stilt parking, sustainability systems, or vertical mobility</p>
                </div>
              </div>
              <div className="calc-addons-grid">
                {CONSTRUCTION_ADDONS.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      className={`calc-addon-card ${checked ? 'active' : ''}`}
                      onClick={() => toggleAddon(addon.id)}
                    >
                      <div className="calc-addon-left">
                        <span className="calc-addon-icon"><i className={`fa ${addon.icon}`} /></span>
                        <div>
                          <strong>{addon.label}</strong>
                          <span>{addon.desc}</span>
                        </div>
                      </div>
                      <span className="calc-toggle-indicator">
                        <i className={`fa ${checked ? 'fa-check-circle' : 'fa-plus-circle'}`} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: STICKY LIVE COST DASHBOARD */}
          <aside className="calc-summary-col">
            <div className="calc-dashboard">
              <div className="calc-dash-top">
                <span className="calc-dash-eyebrow">Estimated Project Investment</span>
                <div className="calc-dash-total">
                  <strong>{formatINRCompact(calculation.grandTotal)}</strong>
                  <span>{formatINR(calculation.grandTotal)}</span>
                </div>
                <div className="calc-dash-kpis">
                  <div>
                    <small>Blended Rate</small>
                    <b>{formatINR(calculation.effectiveRate)} / sq ft</b>
                  </div>
                  <div>
                    <small>Total Area</small>
                    <b>{totalBuiltUpSqFt.toLocaleString('en-IN')} sq ft</b>
                  </div>
                  <div>
                    <small>Est. Duration</small>
                    <b>{calculation.minMonths}–{calculation.maxMonths} Mo</b>
                  </div>
                </div>
              </div>

              {/* Stacked Proportional Bar */}
              <div className="calc-bar-section">
                <div className="calc-stacked-bar" aria-label="Cost distribution">
                  {calculation.breakdown.map((b) => (
                    <div
                      key={b.key}
                      style={{ width: `${b.pct}%`, background: b.color }}
                      title={`${b.label}: ${b.pct}%`}
                    />
                  ))}
                </div>
                <div className="calc-bar-meta">
                  <span>Core Civil: {formatINRCompact(calculation.coreConstructionCost)}</span>
                  {calculation.interiorCost > 0 && (
                    <span>Interiors: {formatINRCompact(calculation.interiorCost)}</span>
                  )}
                  {calculation.addonsTotal > 0 && (
                    <span>Add-Ons: {formatINRCompact(calculation.addonsTotal)}</span>
                  )}
                </div>
              </div>

              {/* Dashboard View Tabs */}
              <div className="calc-dash-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'breakdown'}
                  className={activeTab === 'breakdown' ? 'active' : ''}
                  onClick={() => setActiveTab('breakdown')}
                >
                  BOQ Split
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'materials'}
                  className={activeTab === 'materials' ? 'active' : ''}
                  onClick={() => setActiveTab('materials')}
                >
                  Materials
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'milestones'}
                  className={activeTab === 'milestones' ? 'active' : ''}
                  onClick={() => setActiveTab('milestones')}
                >
                  Milestones
                </button>
              </div>

              {/* Tab Content */}
              <div className="calc-dash-body">
                {activeTab === 'breakdown' && (
                  <div className="calc-list">
                    {calculation.breakdown.map((item) => (
                      <div key={item.key} className="calc-list-row">
                        <div className="calc-list-title">
                          <span className="calc-dot" style={{ background: item.color }} />
                          <div>
                            <strong>{item.label}</strong>
                            <small>{item.desc}</small>
                          </div>
                        </div>
                        <div className="calc-list-val">
                          <b>{formatINR(item.amount)}</b>
                          <span>{item.pct}%</span>
                        </div>
                      </div>
                    ))}

                    {calculation.interiorCost > 0 && (
                      <div className="calc-list-row calc-list-extra">
                        <div className="calc-list-title">
                          <span className="calc-dot" style={{ background: '#c8a96e' }} />
                          <div>
                            <strong>{interiorPkg.label}</strong>
                            <small>{interiorPkg.desc}</small>
                          </div>
                        </div>
                        <div className="calc-list-val">
                          <b>{formatINR(calculation.interiorCost)}</b>
                          <span>{formatINR(interiorPkg.rate)}/sq ft</span>
                        </div>
                      </div>
                    )}

                    {calculation.addonItems.map((addon) => (
                      <div key={addon.id} className="calc-list-row calc-list-extra">
                        <div className="calc-list-title">
                          <span className="calc-dot" style={{ background: '#e8d5a8' }} />
                          <div>
                            <strong>{addon.label}</strong>
                            <small>Optional Engineering Add-on</small>
                          </div>
                        </div>
                        <div className="calc-list-val">
                          <b>{formatINR(addon.calculatedCost)}</b>
                          <span>Included</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'materials' && (
                  <div className="calc-materials-grid">
                    {calculation.materials.map((mat) => (
                      <div key={mat.id} className="calc-material-card">
                        <i className={`fa ${mat.icon}`} />
                        <span>{mat.label}</span>
                        <strong>{mat.display}</strong>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'milestones' && (
                  <div className="calc-list">
                    {calculation.milestones.map((m) => (
                      <div key={m.stage} className="calc-list-row">
                        <div className="calc-list-title">
                          <span className="calc-stage-pill">{m.stage}</span>
                          <div>
                            <strong>{m.title}</strong>
                            <small>Verified on-site progress stage</small>
                          </div>
                        </div>
                        <div className="calc-list-val">
                          <b>{formatINR(m.amount)}</b>
                          <span>{m.pct}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="calc-dash-actions">
                <button
                  type="button"
                  className="btn btn-gold btn-full"
                  onClick={handleEnquireWithEstimate}
                >
                  Lock Estimate &amp; Book Consultation <i className="fa fa-arrow-right" />
                </button>
                <div className="calc-dash-subactions">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-light btn-sm"
                  >
                    <i className="fab fa-whatsapp" /> Share on WhatsApp
                  </a>
                  <button
                    type="button"
                    className="btn btn-outline-light btn-sm"
                    onClick={() => window.print()}
                  >
                    <i className="fa fa-print" /> Print Summary
                  </button>
                </div>
              </div>
            </div>

            <div className="calc-footnote">
              <i className="fa fa-info-circle" />
              <p>
                <strong>Indicative Engineering Estimate:</strong> Covers standard soil bearing capacity (150+ kN/m²).
                18% GST, municipal plan sanction fees, borewell/utility deposits, and deep pile foundations are
                evaluated post site soil inspection.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
