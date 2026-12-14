import { useState, useEffect } from 'react';

export default function Navbar({ activeSection, activePage, onNavigateHome, onOpenPage }) {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let rafId = 0;

    const updateNav = () => {
      rafId = 0;
      const y = window.scrollY;
      const nextScrolled = y > 60;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (y > 300 && y > lastY + 4) {
        setHidden((prev) => (prev ? prev : true));
      } else if (y < lastY - 4) {
        setHidden((prev) => (prev ? false : prev));
      }
      lastY = y;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateNav);
    };

    updateNav();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const links = [
    { href: '#hero', id: 'hero', label: 'Home' },
    { href: '#about-us', id: 'about', label: 'About Us', page: 'about-us' },
    { href: '#services', id: 'services', label: 'Services' },
    { href: '#projects', id: 'projects', label: 'Projects' },
    { href: '#process', id: 'process', label: 'Process' },
    { href: '#blogs', id: 'blogs', label: 'Blogs', page: 'blogs' },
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

  const isLightPage = activePage === 'about-us' || activePage === 'blogs';

  return (
    <header
      id="navbar"
      className={`${scrolled ? 'scrolled' : ''} ${hidden ? 'nav-hidden' : ''} ${
        isLightPage ? 'navbar--light' : ''
      }`.trim()}
    >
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
