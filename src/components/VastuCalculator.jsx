import { useState, useMemo } from 'react';
import {
  CONSTRUCTION_CITIES,
  VASTU_PROPERTY_TYPES,
  VASTU_SCOPES,
  VASTU_MODES,
  VASTU_DIRECTIONS,
  VASTU_ZONES_SHORT,
  VASTU_ROOM_RULES,
  VASTU_REMEDY_LEVELS,
  VASTU_MANDALA_GRID,
  formatINR,
  formatINRCompact,
} from '../data/calculatorData';

const OPTIMAL_ZONES = {
  entrance: 'NE',
  kitchen: 'SE',
  master: 'SW',
  pooja: 'NE',
  toilet: 'NW',
  water: 'NE',
};

const SAMPLE_FLAWED_ZONES = {
  entrance: 'SW',
  kitchen: 'NE',
  master: 'SE',
  pooja: 'S',
  toilet: 'NE',
  water: 'SW',
};

export default function VastuCalculator({ onBackHome, onSwitchPage, onProceedToEnquiry }) {
  const [propertyId, setPropertyId] = useState('plot-villa');
  const [areaSqFt, setAreaSqFt] = useState(2200);
  const [scopeId, setScopeId] = useState('audit-remedy');
  const [modeId, setModeId] = useState('onsite');
  const [cityId, setCityId] = useState('bangalore');
  const [entranceDir, setEntranceDir] = useState('E');
  const [roomZones, setRoomZones] = useState({
    kitchen: 'SE',
    master: 'SW',
    pooja: 'NE',
    toilet: 'NW',
    water: 'N',
  });
  const [remedyLevelId, setRemedyLevelId] = useState('level1');
  const [activeTab, setActiveTab] = useState('cost');

  const safeArea = Math.max(400, Math.min(25000, Number(areaSqFt) || 400));

  const propertyType = VASTU_PROPERTY_TYPES.find((p) => p.id === propertyId) || VASTU_PROPERTY_TYPES[0];
  const scope = VASTU_SCOPES.find((s) => s.id === scopeId) || VASTU_SCOPES[0];
  const mode = VASTU_MODES.find((m) => m.id === modeId) || VASTU_MODES[0];
  const city = CONSTRUCTION_CITIES.find((c) => c.id === cityId) || CONSTRUCTION_CITIES[0];
  const entranceInfo = VASTU_DIRECTIONS.find((d) => d.id === entranceDir) || VASTU_DIRECTIONS[0];
  const remedyLevel = VASTU_REMEDY_LEVELS.find((r) => r.id === remedyLevelId) || VASTU_REMEDY_LEVELS[0];

  const handleRoomZoneChange = (roomId, zone) => {
    setRoomZones((prev) => ({ ...prev, [roomId]: zone }));
  };

  const applyPreset = (preset) => {
    setEntranceDir(preset.entrance);
    setRoomZones({
      kitchen: preset.kitchen,
      master: preset.master,
      pooja: preset.pooja,
      toilet: preset.toilet,
      water: preset.water,
    });
  };

  const analysis = useMemo(() => {
    let rawScore = 62 + entranceInfo.scoreImpact;
    let issueCount = entranceInfo.scoreImpact < 4 ? 1 : 0;

    const diagnostics = [
      {
        id: 'entrance',
        label: `Main Entrance / Facing (${entranceInfo.label})`,
        zone: entranceInfo.id,
        tier:
          entranceInfo.scoreImpact >= 14
            ? 'optimal'
            : entranceInfo.scoreImpact >= 4
            ? 'moderate'
            : 'critical',
        statusText: entranceInfo.status,
        note: `${entranceInfo.deity} (${entranceInfo.element} element). ${
          entranceInfo.scoreImpact >= 14
            ? 'Supports natural sunlight and auspicious positive energy influx.'
            : entranceInfo.scoreImpact >= 4
            ? 'Balanced with selective threshold framing and warm entrance lighting.'
            : 'Requires directional threshold metal strips, Vastu balancing, or entry orientation cure.'
        }`,
      },
    ];

    VASTU_ROOM_RULES.forEach((rule) => {
      const selectedZone = roomZones[rule.id];
      let tier = 'critical';
      let delta = -9;

      if (rule.ideal.includes(selectedZone)) {
        tier = 'optimal';
        delta = 7;
      } else if (rule.good.includes(selectedZone)) {
        tier = 'good';
        delta = 4;
      } else if (rule.moderate.includes(selectedZone)) {
        tier = 'moderate';
        delta = 0;
        issueCount += 0.5;
      } else {
        tier = 'critical';
        delta = -9;
        issueCount += 1;
      }

      rawScore += delta;
      diagnostics.push({
        id: rule.id,
        label: rule.label,
        zone: selectedZone,
        tier,
        statusText:
          tier === 'optimal'
            ? 'Ideal Zone'
            : tier === 'good'
            ? 'Auspicious'
            : tier === 'moderate'
            ? 'Mild Balance Needed'
            : 'Dosha Detected',
        note: rule.notes[tier],
      });
    });

    const harmonyScore = Math.max(24, Math.min(99, Math.round(rawScore)));
    const roundedIssues = Math.ceil(issueCount);

    // Fee computation
    const baseAuditFee = Math.round(
      (propertyType.baseFee + safeArea * propertyType.ratePerSqFt * 0.65) * scope.multiplier * (0.92 + city.factor * 0.08)
    );
    const visitFee = mode.visitCost > 0 ? Math.round(mode.visitCost * city.factor) : 0;
    const blueprintRevisionFee = scope.id === 'blueprint' ? Math.round(safeArea * 4.5) : Math.round(safeArea * 3);

    const hasRemedyNeed = scope.id !== 'blueprint' || roundedIssues > 0;
    const estimatedRemedyCost =
      scope.id === 'blueprint' && roundedIssues === 0
        ? 0
        : Math.round(
            (remedyLevel.baseCost + roundedIssues * remedyLevel.perIssueCost) *
              (0.85 + Math.min(safeArea, 8000) / 16000) *
              (scope.id === 'blueprint' ? 0.35 : 1)
          );

    const totalCost = baseAuditFee + visitFee + blueprintRevisionFee + estimatedRemedyCost;

    const scoreGrade =
      harmonyScore >= 85
        ? { label: 'Highly Harmonious', color: '#4ade80' }
        : harmonyScore >= 65
        ? { label: 'Moderately Balanced', color: '#e8d5a8' }
        : { label: 'Correction Recommended', color: '#f87171' };

    return {
      harmonyScore,
      scoreGrade,
      roundedIssues,
      diagnostics,
      baseAuditFee,
      visitFee,
      blueprintRevisionFee,
      estimatedRemedyCost,
      hasRemedyNeed,
      totalCost,
    };
  }, [propertyType, safeArea, scope, mode, city, entranceInfo, roomZones, remedyLevel]);

  const mandalaWithOccupants = useMemo(() => {
    return VASTU_MANDALA_GRID.map((cell) => {
      const occupants = [];
      if (entranceDir === cell.id) {
        occupants.push({
          label: 'Entry',
          tier: entranceInfo.scoreImpact >= 14 ? 'optimal' : entranceInfo.scoreImpact >= 4 ? 'moderate' : 'critical',
        });
      }
      VASTU_ROOM_RULES.forEach((rule) => {
        if (roomZones[rule.id] === cell.id) {
          const diag = analysis.diagnostics.find((d) => d.id === rule.id);
          occupants.push({
            label: rule.id === 'master' ? 'Master' : rule.id === 'toilet' ? 'Bath' : rule.id.charAt(0).toUpperCase() + rule.id.slice(1),
            tier: diag ? diag.tier : 'moderate',
          });
        }
      });

      const hasCritical = occupants.some((o) => o.tier === 'critical');
      const hasOptimal = occupants.some((o) => o.tier === 'optimal' || o.tier === 'good');
      const cellState = hasCritical ? 'critical' : occupants.length > 0 && hasOptimal ? 'optimal' : occupants.length > 0 ? 'moderate' : 'neutral';

      return { ...cell, occupants, cellState };
    });
  }, [entranceDir, entranceInfo, roomZones, analysis.diagnostics]);

  const mapBudgetOption = (total) => {
    if (total <= 500000) return 'Under ₹5 Lakhs (Design / Vastu Consultation)';
    if (total <= 1500000) return '₹5 Lakhs – ₹15 Lakhs';
    if (total <= 3500000) return '₹15 Lakhs – ₹35 Lakhs';
    if (total <= 7500000) return '₹35 Lakhs – ₹75 Lakhs';
    if (total <= 15000000) return '₹75 Lakhs – ₹1.5 Crore';
    return '₹1.5 Crore+';
  };

  const handleBookVastuConsultation = () => {
    const issueSummary = analysis.diagnostics
      .filter((d) => d.tier === 'critical' || d.tier === 'moderate')
      .map((d) => `${d.label} in ${d.zone} (${d.statusText})`)
      .join('; ');

    onProceedToEnquiry({
      bannerLabel: `Vastu Audit & Cost Estimate — ${formatINR(analysis.totalCost)} (Score: ${analysis.harmonyScore}/100)`,
      service: 'Vastu Consultation & Audit',
      budget: mapBudgetOption(analysis.totalCost),
      kind: `${propertyType.label} — Vastu ${scope.label}`,
      city: `${city.label} — ${safeArea.toLocaleString('en-IN')} sq ft`,
      brief:
        `Vastu Cost Calculator & Mandala Report:\n` +
        `• Property & Area: ${propertyType.label}, ${safeArea.toLocaleString('en-IN')} sq ft in ${city.label}\n` +
        `• Service Scope: ${scope.label} (${mode.label})\n` +
        `• Main Entrance: ${entranceInfo.label}\n` +
        `• Room Zones: Kitchen (${roomZones.kitchen}), Master (${roomZones.master}), Pooja (${roomZones.pooja}), Washroom (${roomZones.toilet}), Water (${roomZones.water})\n` +
        `• Live Vastu Harmony Score: ${analysis.harmonyScore}/100 (${analysis.scoreGrade.label})\n` +
        `• Key Observations: ${issueSummary || 'All primary zones well aligned'}\n` +
        `• Remedy Tier: ${remedyLevel.label}\n` +
        `• Total Estimated Vastu Cost: ${formatINR(analysis.totalCost)}`,
    });
  };

  const whatsappShareUrl = useMemo(() => {
    const msg =
      `Hello Efive Studio, I ran a Vastu Cost & Compliance check on your website:%0A%0A` +
      `• Property: ${encodeURIComponent(propertyType.label)} (${safeArea.toLocaleString('en-IN')} sq ft, ${encodeURIComponent(city.label)})%0A` +
      `• Scope: ${encodeURIComponent(scope.label)}%0A` +
      `• Facing: ${encodeURIComponent(entranceInfo.label)}%0A` +
      `• Vastu Score: ${analysis.harmonyScore}/100 (${encodeURIComponent(analysis.scoreGrade.label)})%0A` +
      `• Estimated Total Cost: ${encodeURIComponent(formatINR(analysis.totalCost))}%0A%0A` +
      `Please help schedule a Vastu architect consultation.`;
    return `https://wa.me/918690020072?text=${msg}`;
  }, [propertyType, safeArea, city, scope, entranceInfo, analysis]);

  return (
    <div className="calc-page">
      {/* ─── DARK EDITORIAL HERO HEADER ─── */}
      <section className="calc-hero">
        <div className="calc-hero-bg calc-hero-bg--vastu" />
        <div className="container calc-hero-inner">
          <div className="calc-top-bar">
            <button type="button" className="calc-back-btn" onClick={onBackHome}>
              <i className="fa fa-arrow-left" /> Back to Efive Studio
            </button>

            <div className="calc-switcher" role="tablist" aria-label="Calculator Switcher">
              <button
                type="button"
                role="tab"
                aria-selected="false"
                className="calc-switch-btn"
                onClick={() => onSwitchPage('construction-calculator')}
              >
                <i className="fa fa-calculator" /> Construction Cost
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="calc-switch-btn active"
              >
                <i className="fa fa-compass" /> Vastu Cost
              </button>
            </div>
          </div>

          <div className="calc-hero-copy">
            <span className="section-label light">Vastu Shastra &amp; Spatial Energy</span>
            <h1 className="calc-hero-title">
              Vastu <em>Cost Calculator</em> &amp; Zone Audit
            </h1>
            <p className="calc-hero-sub">
              Evaluate your space against the 9-Zone Vastu Purusha Mandala, receive an instant directional harmony score,
              and calculate exact consultation, blueprint revision, and remedy implementation costs.
            </p>
          </div>
        </div>
      </section>

      {/* ─── MAIN WORKSPACE ─── */}
      <section className="calc-workspace-wrap">
        <div className="container calc-workspace">
          {/* LEFT: CONFIGURATOR */}
          <div className="calc-config-col">
            {/* Step 1: Property & Area */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">01</span>
                <div>
                  <h3>Property Typology &amp; Area</h3>
                  <p>Select your building type and total plot or carpet area</p>
                </div>
              </div>

              <div className="calc-city-grid">
                {VASTU_PROPERTY_TYPES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`calc-chip ${propertyId === p.id ? 'active' : ''}`}
                    onClick={() => setPropertyId(p.id)}
                  >
                    <strong><i className={`fa ${p.icon}`} /> {p.label}</strong>
                    <span>Base {formatINR(p.baseFee)}</span>
                  </button>
                ))}
              </div>

              <div className="calc-area-control mt-3">
                <div className="calc-area-top">
                  <label htmlFor="vastuAreaInput">Total Built-up / Plot Area (sq ft)</label>
                  <div className="calc-number-box">
                    <input
                      id="vastuAreaInput"
                      type="number"
                      min="400"
                      max="25000"
                      step="100"
                      value={areaSqFt}
                      onChange={(e) => setAreaSqFt(e.target.value)}
                    />
                    <span>sq ft</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="500"
                  max="10000"
                  step="100"
                  value={Math.min(10000, Math.max(500, safeArea))}
                  onChange={(e) => setAreaSqFt(Number(e.target.value))}
                  className="calc-slider"
                  aria-label="Vastu Property Area slider"
                />
                <div className="calc-slider-marks">
                  <span>500 sq ft</span>
                  <span>3,000 sq ft</span>
                  <span>6,000 sq ft</span>
                  <span>10,000+ sq ft</span>
                </div>
              </div>
            </div>

            {/* Step 2: Scope, Mode & City */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">02</span>
                <div>
                  <h3>Vastu Service Scope &amp; Visit Mode</h3>
                  <p>Choose between new layout planning, non-demolition audit, or structural remodelling</p>
                </div>
              </div>

              <div className="calc-scope-stack">
                {VASTU_SCOPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`calc-select-card ${scopeId === s.id ? 'active' : ''}`}
                    onClick={() => setScopeId(s.id)}
                  >
                    <div className="calc-card-info">
                      <div className="calc-interior-top">
                        <strong>{s.label}</strong>
                        <span className="calc-rate-pill">{s.timeline}</span>
                      </div>
                      <span>{s.desc}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="calc-type-grid mt-3">
                {VASTU_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`calc-select-card ${modeId === m.id ? 'active' : ''}`}
                    onClick={() => setModeId(m.id)}
                  >
                    <div className="calc-card-info">
                      <div className="calc-interior-top">
                        <strong>{m.label}</strong>
                        <span className="calc-rate-pill">
                          {m.visitCost === 0 ? 'Remote' : `+${formatINR(Math.round(m.visitCost * city.factor))}`}
                        </span>
                      </div>
                      <span>{m.desc}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="calc-floors-wrap">
                <span className="calc-sub-label">Property City</span>
                <div className="calc-city-pills-sm">
                  {CONSTRUCTION_CITIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`calc-pill-sm ${cityId === c.id ? 'active' : ''}`}
                      onClick={() => setCityId(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Entrance Orientation */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">03</span>
                <div>
                  <h3>Plot / Main Entrance Facing</h3>
                  <p>Select which compass direction your main doorway or plot faces</p>
                </div>
              </div>

              <div className="vastu-dir-grid">
                {VASTU_DIRECTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`vastu-dir-card ${entranceDir === d.id ? 'active' : ''}`}
                    onClick={() => setEntranceDir(d.id)}
                  >
                    <div className="vastu-dir-top">
                      <strong>{d.id}</strong>
                      <span
                        className={`vastu-badge ${
                          d.scoreImpact >= 14 ? 'ok' : d.scoreImpact >= 4 ? 'mid' : 'warn'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <span className="vastu-dir-name">{d.label}</span>
                    <small>{d.deity} · {d.element}</small>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 4: Room & Zone Placement */}
            <div className="calc-panel">
              <div className="calc-panel-head calc-panel-head--between">
                <div className="calc-panel-head-left">
                  <span className="calc-step-badge">04</span>
                  <div>
                    <h3>Key Zone Placement Audit</h3>
                    <p>Map your existing or planned room directions to estimate rectification scope</p>
                  </div>
                </div>
                <div className="vastu-preset-btns">
                  <button
                    type="button"
                    className="vastu-preset-btn"
                    onClick={() => applyPreset(OPTIMAL_ZONES)}
                  >
                    Ideal Layout
                  </button>
                  <button
                    type="button"
                    className="vastu-preset-btn"
                    onClick={() => applyPreset(SAMPLE_FLAWED_ZONES)}
                  >
                    Sample Dosha
                  </button>
                </div>
              </div>

              <div className="vastu-rooms-list">
                {VASTU_ROOM_RULES.map((rule) => {
                  const currentZone = roomZones[rule.id];
                  const diag = analysis.diagnostics.find((d) => d.id === rule.id);
                  return (
                    <div key={rule.id} className="vastu-room-row">
                      <div className="vastu-room-title">
                        <span className="calc-addon-icon"><i className={`fa ${rule.icon}`} /></span>
                        <div>
                          <strong>{rule.label}</strong>
                          <span className={`vastu-inline-status ${diag?.tier || 'moderate'}`}>
                            {diag?.statusText} (Ideal: {rule.ideal.join(' / ')})
                          </span>
                        </div>
                      </div>
                      <div className="vastu-zone-pills">
                        {VASTU_ZONES_SHORT.map((z) => (
                          <button
                            key={z}
                            type="button"
                            className={`vastu-zone-btn ${currentZone === z ? 'active' : ''}`}
                            onClick={() => handleRoomZoneChange(rule.id, z)}
                          >
                            {z}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 5: Remedy Preference */}
            <div className="calc-panel">
              <div className="calc-panel-head">
                <span className="calc-step-badge">05</span>
                <div>
                  <h3>Preferred Remedy / Implementation Level</h3>
                  <p>Select how detected Vastu imbalances should be resolved</p>
                </div>
              </div>
              <div className="calc-scope-stack">
                {VASTU_REMEDY_LEVELS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`calc-select-card ${remedyLevelId === r.id ? 'active' : ''}`}
                    onClick={() => setRemedyLevelId(r.id)}
                  >
                    <div className="calc-card-info">
                      <div className="calc-interior-top">
                        <strong>{r.label}</strong>
                        <span className="calc-rate-pill">From {formatINR(r.baseCost)}</span>
                      </div>
                      <span>{r.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: STICKY VASTU MANDALA & COST DASHBOARD */}
          <aside className="calc-summary-col">
            <div className="calc-dashboard">
              {/* Top Cost & Harmony Score */}
              <div className="calc-dash-top">
                <div className="vastu-dash-header">
                  <div>
                    <span className="calc-dash-eyebrow">Total Vastu Budget</span>
                    <div className="calc-dash-total">
                      <strong>{formatINR(analysis.totalCost)}</strong>
                      <span>{formatINRCompact(analysis.totalCost)} · Est. Fee + Remedies</span>
                    </div>
                  </div>
                  <div className="vastu-score-ring">
                    <span className="vastu-score-num" style={{ color: analysis.scoreGrade.color }}>
                      {analysis.harmonyScore}
                    </span>
                    <small>/ 100 Score</small>
                  </div>
                </div>

                <div className="calc-dash-kpis">
                  <div>
                    <small>Harmony Grade</small>
                    <b style={{ color: analysis.scoreGrade.color }}>{analysis.scoreGrade.label}</b>
                  </div>
                  <div>
                    <small>Zones Flagged</small>
                    <b>{analysis.roundedIssues} {analysis.roundedIssues === 1 ? 'Zone' : 'Zones'}</b>
                  </div>
                  <div>
                    <small>Delivery</small>
                    <b>{scope.timeline}</b>
                  </div>
                </div>
              </div>

              {/* Interactive 9-Zone Vastu Purusha Mandala */}
              <div className="vastu-mandala-wrap">
                <div className="vastu-mandala-head">
                  <span>Live 9-Zone Vastu Purusha Mandala</span>
                  <small>Facing: {entranceDir}</small>
                </div>
                <div className="vastu-mandala-grid">
                  {mandalaWithOccupants.map((cell) => (
                    <div key={cell.id} className={`vastu-cell vastu-cell--${cell.cellState}`}>
                      <div className="vastu-cell-top">
                        <strong>{cell.id}</strong>
                        <span>{cell.element}</span>
                      </div>
                      <div className="vastu-cell-sanskrit">{cell.sanskrit}</div>
                      {cell.occupants.length > 0 ? (
                        <div className="vastu-cell-tags">
                          {cell.occupants.map((occ) => (
                            <span key={occ.label} className={`vastu-occ-tag vastu-occ--${occ.tier}`}>
                              {occ.label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="vastu-cell-ideal">{cell.ideal}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Dashboard Tabs */}
              <div className="calc-dash-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'cost'}
                  className={activeTab === 'cost' ? 'active' : ''}
                  onClick={() => setActiveTab('cost')}
                >
                  Cost Split
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'diagnostics'}
                  className={activeTab === 'diagnostics' ? 'active' : ''}
                  onClick={() => setActiveTab('diagnostics')}
                >
                  Zone Report ({analysis.diagnostics.length})
                </button>
              </div>

              <div className="calc-dash-body">
                {activeTab === 'cost' && (
                  <div className="calc-list">
                    <div className="calc-list-row">
                      <div className="calc-list-title">
                        <span className="calc-dot" style={{ background: '#c8a96e' }} />
                        <div>
                          <strong>Vastu Audit &amp; 81-Pada Mapping Fee</strong>
                          <small>{propertyType.label} · {safeArea.toLocaleString('en-IN')} sq ft</small>
                        </div>
                      </div>
                      <div className="calc-list-val">
                        <b>{formatINR(analysis.baseAuditFee)}</b>
                        <span>Core Fee</span>
                      </div>
                    </div>

                    <div className="calc-list-row">
                      <div className="calc-list-title">
                        <span className="calc-dot" style={{ background: '#e8d5a8' }} />
                        <div>
                          <strong>CAD Vastu Grid &amp; Direction Plan</strong>
                          <small>Marked furniture, stove, bed &amp; utility zoning</small>
                        </div>
                      </div>
                      <div className="calc-list-val">
                        <b>{formatINR(analysis.blueprintRevisionFee)}</b>
                        <span>Deliverable</span>
                      </div>
                    </div>

                    {analysis.visitFee > 0 && (
                      <div className="calc-list-row">
                        <div className="calc-list-title">
                          <span className="calc-dot" style={{ background: '#a8874c' }} />
                          <div>
                            <strong>On-Site Compass &amp; Energy Visit</strong>
                            <small>{city.label} physical site inspection</small>
                          </div>
                        </div>
                        <div className="calc-list-val">
                          <b>{formatINR(analysis.visitFee)}</b>
                          <span>Site Visit</span>
                        </div>
                      </div>
                    )}

                    <div className="calc-list-row calc-list-extra">
                      <div className="calc-list-title">
                        <span className="calc-dot" style={{ background: '#9c968b' }} />
                        <div>
                          <strong>Estimated Remedy / Rectification Cost</strong>
                          <small>
                            {analysis.estimatedRemedyCost === 0
                              ? 'All zones harmonious in pre-construction plan'
                              : `${remedyLevel.label} (${analysis.roundedIssues} flagged)`}
                          </small>
                        </div>
                      </div>
                      <div className="calc-list-val">
                        <b>{formatINR(analysis.estimatedRemedyCost)}</b>
                        <span>{analysis.estimatedRemedyCost === 0 ? 'Optimal' : 'Est. Cures'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'diagnostics' && (
                  <div className="vastu-diag-list">
                    {analysis.diagnostics.map((d) => (
                      <div key={d.id} className={`vastu-diag-card vastu-diag--${d.tier}`}>
                        <div className="vastu-diag-head">
                          <strong>{d.label}</strong>
                          <span>{d.zone} · {d.statusText}</span>
                        </div>
                        <p>{d.note}</p>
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
                  onClick={handleBookVastuConsultation}
                >
                  Book Vastu Consultation with Report <i className="fa fa-arrow-right" />
                </button>
                <div className="calc-dash-subactions">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline-light btn-sm"
                  >
                    <i className="fab fa-whatsapp" /> Share Report
                  </a>
                  <button
                    type="button"
                    className="btn btn-outline-light btn-sm"
                    onClick={() => window.print()}
                  >
                    <i className="fa fa-print" /> Print Report
                  </button>
                </div>
              </div>
            </div>

            <div className="calc-footnote">
              <i className="fa fa-info-circle" />
              <p>
                <strong>Vastu Practice Note:</strong> Our architects integrate classical Vastu Shastra with daylighting,
                cross-ventilation, and structural sanity — prioritizing non-destructive remedies wherever possible.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
