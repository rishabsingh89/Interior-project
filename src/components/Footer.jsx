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
            <a href="/" className="logo brand-lockup brand-lockup--footer" aria-label="Efive Studio Home" onClick={(e) => handleSection(e, 'hero')}>
              <img src="/efive-symbol.svg" alt="Efive Studio" className="brand-symbol" />
            </a>
            <p>Efive Studio — Architecture, interior design, and turnkey execution across India.</p>
          </div>

          <div className="footer-links-group">
            <h4>Studio</h4>
            <ul>
              <li><a href="/about-us" onClick={(e) => handlePage(e, 'about-us')}>About Us &amp; Team</a></li>
              <li><a href="/#latest-projects" onClick={(e) => handleSection(e, 'latest-projects')}>Our Latest Project</a></li>
              <li><a href="/#services" onClick={(e) => handleSection(e, 'services')}>Services</a></li>
              <li><a href="/#projects" onClick={(e) => handleSection(e, 'projects')}>Portfolio</a></li>
              <li><a href="/#process" onClick={(e) => handleSection(e, 'process')}>Our Process</a></li>
              <li><a href="/blogs" onClick={(e) => handlePage(e, 'blogs')}>Blogs &amp; Journal</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>Tools &amp; Services</h4>
            <ul>
              <li>
                <a href="/construction-calculator" onClick={(e) => handlePage(e, 'construction-calculator')}>
                  Construction Cost Calculator
                </a>
              </li>
              <li>
                <a href="/vastu-calculator" onClick={(e) => handlePage(e, 'vastu-calculator')}>
                  Vastu Cost Calculator
                </a>
              </li>
              <li><a href="/#services" onClick={(e) => handleSection(e, 'services')}>Architecture Design</a></li>
              <li><a href="/#services" onClick={(e) => handleSection(e, 'services')}>Interior Design</a></li>
              <li><a href="/#services" onClick={(e) => handleSection(e, 'services')}>Vastu Design</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>Contact</h4>
            <ul>
              <li><a href="tel:+918690020072">+91 86900 20072</a></li>
              <li><a href="mailto:abhimanyu@efivestudio.in">abhimanyu@efivestudio.in</a></li>
              <li className="footer-locations-row">
                <span className="footer-location-pills">
                  <span>Gurgaon</span>
                  <span>Noida</span>
                  <span>Greater Noida</span>
                </span>
              </li>
              <li className="footer-location-note">Delhi NCR · Design &amp; Vastu Studio</li>
              <li className="footer-social-row">
                <a href="https://www.instagram.com/efive_studio/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <i className="fab fa-instagram" />
                </a>
                <a href="https://www.linkedin.com/in/ar-abhimanyu-285158210/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <i className="fab fa-linkedin-in" />
                </a>
                <a href="https://in.pinterest.com/efivestudio/" target="_blank" rel="noopener noreferrer" aria-label="Pinterest">
                  <i className="fab fa-pinterest-p" />
                </a>
                <a href="https://www.efive.store/" target="_blank" rel="noopener noreferrer" aria-label="EFIVE.store">
                  <i className="fa fa-couch" />
                </a>
              </li>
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
