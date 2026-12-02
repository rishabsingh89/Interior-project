import { useState, useEffect } from 'react';

export default function Navbar({ activeSection, activePage, onNavigateHome, onOpenPage }) {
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
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { href: '#about-us', id: 'about', label: 'About Us', page: 'about-us' },
    { href: '#services', id: 'services', label: 'Services' },
    { href: '#projects', id: 'projects', label: 'Projects' },
    { href: '#process', id: 'process', label: 'Process' },
    { href: '#pricing', id: 'pricing', label: 'Packages' },
    { href: '#why-us', id: 'why-us', label: 'Why Us' },
  ];

  const handleNavClick = (e, linkOrSectionId) => {
    e.preventDefault();
    setMenuOpen(false);
    if (typeof linkOrSectionId === 'object' && linkOrSectionId.page && onOpenPage) {
      onOpenPage(linkOrSectionId.page);
      return;
    }
    const sectionId = typeof linkOrSectionId === 'string' ? linkOrSectionId : linkOrSectionId.id;
    onNavigateHome(sectionId);
  };

  return (
    <header id="navbar" className={`${scrolled ? 'scrolled' : ''} ${hidden ? 'nav-hidden' : ''}`}>
      <div className="nav-container">
        <a
          href="#hero"
          className="logo brand-lockup"
          aria-label="Efive Studio Home"
          onClick={(e) => handleNavClick(e, 'hero')}
        >
          <img src="/efive-symbol.svg" alt="Efive Studio" className="brand-symbol" />
        </a>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {links.map((lk) => {
            const isActive = lk.page
              ? activePage === lk.page || (activePage === 'home' && activeSection === lk.id)
              : activePage === 'home' && activeSection === lk.id;
            return (
              <a
                key={lk.id}
                href={lk.href}
                className={isActive ? 'nav-active' : ''}
                onClick={(e) => handleNavClick(e, lk)}
              >
                {lk.label}
              </a>
            );
          })}
          <a href="#contact" className="nav-cta" onClick={(e) => handleNavClick(e, 'contact')}>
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
