export default function Footer({ onOpenLegal }) {
  return (
    <footer id="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <a href="#hero" className="logo">
              <img src="/efivestudio.png" alt="Efive Studio" className="logo-img logo-img--footer" />
            </a>
            <p>Efive Studio — Architecture, interior design, and turnkey execution across India.</p>
          </div>

          <div className="footer-links-group">
            <h4>Studio</h4>
            <ul>
              <li><a href="#about">About Efive Studio</a></li>
              <li><a href="#services">Services</a></li>
              <li><a href="#projects">Portfolio</a></li>
              <li><a href="#process">Our Process</a></li>
              <li><a href="#pricing">Packages</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>Services</h4>
            <ul>
              <li><a href="#services">Architecture Design</a></li>
              <li><a href="#services">Interior Design</a></li>
              <li><a href="#services">Turnkey Execution</a></li>
              <li><a href="#services">3D Visualization</a></li>
              <li><a href="#services">Hospitality &amp; Commercial</a></li>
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
