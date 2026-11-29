import { useState, useEffect } from 'react';

export default function Navbar({ activeSection }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 60);
      if (y > 300 && y > lastY + 4) setHidden(true);
      else if (y < lastY - 4) setHidden(false);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { href: '#about', id: 'about', label: 'About' },
    { href: '#services', id: 'services', label: 'Services' },
    { href: '#projects', id: 'projects', label: 'Projects' },
    { href: '#process', id: 'process', label: 'Process' },
    { href: '#pricing', id: 'pricing', label: 'Packages' },
    { href: '#why-us', id: 'why-us', label: 'Why Us' },
  ];

  return (
    <header id="navbar" className={`${scrolled ? 'scrolled' : ''} ${hidden ? 'nav-hidden' : ''}`}>
      <div className="nav-container">
        <a href="#hero" className="logo" aria-label="Efive Studio Home">
          <img src="/efivestudio.png" alt="Efive Studio" className="logo-img" />
        </a>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {links.map((lk) => (
            <a
              key={lk.id}
              href={lk.href}
              className={activeSection === lk.id ? 'nav-active' : ''}
              onClick={() => setMenuOpen(false)}
            >
              {lk.label}
            </a>
          ))}
          <a href="#contact" className="nav-cta" onClick={() => setMenuOpen(false)}>
            Start a Project
          </a>
        </nav>

        <button
          className={`hamburger ${menuOpen ? 'active' : ''}`}
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
