import { useEffect } from 'react';

export default function DetailModal({ modal, onClose, onSelectPreset, onNavigateLink }) {
  useEffect(() => {
    if (!modal) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [modal, onClose]);

  if (!modal) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-card">
        <button type="button" className="modal-close" aria-label="Close modal" onClick={onClose}>
          &times;
        </button>

        {modal.type === 'project' && (
          <>
            <span className="modal-eyebrow">{modal.data.tag}</span>
            <h3 id="modalTitle" className="modal-title">{modal.data.title}</h3>
            {modal.data.image && (
              <img className="modal-img" src={modal.data.image} alt={modal.data.title} />
            )}
            <div className="modal-meta-grid">
              <div><strong>Typical Scale</strong><span>{modal.data.area}</span></div>
              <div><strong>Timeline</strong><span>{modal.data.timeline}</span></div>
              <div><strong>Scope</strong><span>{modal.data.scope}</span></div>
            </div>
            <p className="modal-desc">{modal.data.desc}</p>
            <ul className="modal-list">
              {modal.data.points.map((pt) => (
                <li key={pt}><i className="fa fa-check" /> {pt}</li>
              ))}
            </ul>
            <button
              type="button"
              className="btn btn-dark btn-full"
              onClick={() => onSelectPreset(modal.data.preset)}
            >
              Enquire for {modal.data.title} <i className="fa fa-arrow-right" />
            </button>
          </>
        )}

        {modal.type === 'service' && (
          <>
            <span className="modal-eyebrow">
              {modal.data.num ? `${modal.data.num} · ${modal.data.tag}` : 'Service Scope'}
            </span>
            <h3 id="modalTitle" className="modal-title">{modal.data.title}</h3>
            {modal.data.image && (
              <img className="modal-img" src={modal.data.image} alt={modal.data.title} />
            )}
            <div className="modal-meta-grid">
              <div><strong>Indicative Cost</strong><span>{modal.data.cost}</span></div>
              <div><strong>Typical Duration</strong><span>{modal.data.timeline}</span></div>
              <div><strong>Deliverable</strong><span>{modal.data.deliverable}</span></div>
            </div>
            <p className="modal-desc">{modal.data.desc}</p>
            <ul className="modal-list">
              {modal.data.points.map((pt) => (
                <li key={pt}><i className="fa fa-check" /> {pt}</li>
              ))}
            </ul>
            <button
              type="button"
              className="btn btn-dark btn-full"
              onClick={() => onSelectPreset(modal.data.preset)}
            >
              Request Quote for {modal.data.title} <i className="fa fa-arrow-right" />
            </button>
          </>
        )}

        {modal.type === 'legal' && (
          <>
            <span className="modal-eyebrow">{modal.data.tag}</span>
            <h3 id="modalTitle" className="modal-title">{modal.data.title}</h3>
            <p className="modal-desc">{modal.data.desc}</p>
            {modal.data.points && (
              <ul className="modal-list">
                {modal.data.points.map((pt) => (
                  <li key={pt}><i className="fa fa-check" /> {pt}</li>
                ))}
              </ul>
            )}
            {modal.data.links && (
              <ul className="modal-list">
                {modal.data.links.map((lk) => (
                  <li key={lk.href}>
                    <i className="fa fa-arrow-right" />
                    <a
                      href={lk.href}
                      onClick={(e) => {
                        if (onNavigateLink) {
                          e.preventDefault();
                          onNavigateLink(lk.href);
                        }
                        onClose();
                      }}
                    >
                      {lk.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
