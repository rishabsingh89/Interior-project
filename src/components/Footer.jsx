export default function Footer({ onOpenLegal, onOpenPage, onNavigateHome }) {
  const handleSection = (e, id) => {
    if (!onNavigateHome) return;
    e.preventDefault();
    onNavigateHome(id);
  };

  const handlePage = (e, page) => {
    if (!onOpenPage) return;
    e.preventDefault();
    onOpenPage(page);
  };

  return (
    <footer id="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <a href="#hero" className="logo brand-lockup brand-lockup--footer" aria-label="Efive Studio Home" onClick={(e) => handleSection(e, 'hero')}>
              <img src="/efive-symbol.svg" alt="Efive Studio" className="brand-symbol" />
            </a>
            <p>Efive Studio — Architecture, interior design, and turnkey execution across India.</p>
          </div>

          <div className="footer-links-group">
            <h4>Studio</h4>
            <ul>
              <li><a href="#about" onClick={(e) => handleSection(e, 'about')}>About Efive Studio</a></li>
              <li><a href="#services" onClick={(e) => handleSection(e, 'services')}>Services</a></li>
              <li><a href="#projects" onClick={(e) => handleSection(e, 'projects')}>Portfolio</a></li>
              <li><a href="#process" onClick={(e) => handleSection(e, 'process')}>Our Process</a></li>
              <li><a href="#pricing" onClick={(e) => handleSection(e, 'pricing')}>Packages</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>Tools &amp; Services</h4>
            <ul>
              <li>
                <a href="#construction-calculator" onClick={(e) => handlePage(e, 'construction-calculator')}>
                  Construction Cost Calculator
                </a>
              </li>
              <li>
                <a href="#vastu-calculator" onClick={(e) => handlePage(e, 'vastu-calculator')}>
                  Vastu Cost Calculator
                </a>
              </li>
              <li><a href="#services" onClick={(e) => handleSection(e, 'services')}>Architecture Design</a></li>
              <li><a href="#services" onClick={(e) => handleSection(e, 'services')}>Interior Design</a></li>
              <li><a href="#services" onClick={(e) => handleSection(e, 'services')}>Vastu Design</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>Contact</h4>
            <ul>
              <li><a href="tel:+918690020072">+91 86900 20072</a></li>
              <li><a href="mailto:hello@efivestudio.in">hello@efivestudio.in</a></li>
              <li>Bangalore · Mumbai · Delhi</li>
              <li>Hyderabad · Pune · Goa</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Efive Studio. All rights reserved.</p>
          <div className="footer-legal">
            <button type="button" className="legal-btn" onClick={() => onOpenLegal('privacy')}>Privacy Policy</button>
            <button type="button" className="legal-btn" onClick={() => onOpenLegal('terms')}>Terms of Service</button>
            <button type="button" className="legal-btn" onClick={() => onOpenLegal('sitemap')}>Sitemap</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
