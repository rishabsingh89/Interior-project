import { useId } from 'react';
import { buildStudioWhatsAppHref } from '../utils/whatsapp';

function InstagramSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="pendant-social-svg">
      <rect x="3" y="3" width="18" height="18" rx="5" ry="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" />
    </svg>
  );
}

function WhatsAppSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="pendant-social-svg">
      <path
        d="M12 3.2a8.75 8.75 0 0 0-7.61 13.06L3.3 20.7l4.57-1.08A8.75 8.75 0 1 0 12 3.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9.45 8.85c-.2-.44-.41-.45-.6-.46h-.52c-.18 0-.47.07-.72.34-.25.27-.95.93-.95 2.26 0 1.33.97 2.62 1.11 2.8.14.18 1.88 3 4.64 4.08 2.29.9 2.75.72 3.25.67.5-.05 1.6-.65 1.83-1.28.22-.63.22-1.17.16-1.28-.07-.11-.25-.18-.52-.31-.27-.14-1.6-.79-1.85-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.15-.42-2.18-1.35-.81-.72-1.35-1.6-1.51-1.87-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.47.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.59-1.45-.82-1.99Z"
        fill="currentColor"
      />
    </svg>
  );
}

function LinkedInSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="pendant-social-svg">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="8.1" cy="8.2" r="1.1" fill="currentColor" />
      <path d="M8.1 10.9v6.1" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path
        d="M11.6 17v-6.1m0 2.1c.5-1.4 1.55-2.1 2.95-2.1 1.65 0 2.65 1.08 2.65 2.95V17"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PinterestSvg() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="pendant-social-svg">
      <path
        d="M12 2.75a9.25 9.25 0 0 0-3.37 17.87c-.05-.76-.09-1.93.02-2.76.1-.75.66-4.78.66-4.78s-.17-.34-.17-.84c0-.79.46-1.38 1.03-1.38.49 0 .72.37.72.8 0 .49-.31 1.22-.47 1.9-.14.57.28 1.03.85 1.03 1.02 0 1.81-1.08 1.81-2.63 0-1.38-.99-2.34-2.4-2.34-1.64 0-2.6 1.23-2.6 2.5 0 .49.19 1.02.43 1.31.05.06.05.11.04.17l-.16.65c-.03.11-.09.13-.2.08-.74-.34-1.2-1.42-1.2-2.29 0-1.86 1.35-3.57 3.9-3.57 2.05 0 3.64 1.46 3.64 3.41 0 2.03-1.28 3.67-3.06 3.67-.6 0-1.16-.31-1.35-.68l-.37 1.4c-.13.51-.49 1.15-.73 1.54A9.25 9.25 0 1 0 12 2.75Z"
        fill="currentColor"
      />
    </svg>
  );
}

function GoldenPendantLamp({ uid }) {
  const shadeGradId = `${uid}-shade`;
  const rimGradId = `${uid}-rim`;
  const bulbGradId = `${uid}-bulb`;
  const stemGradId = `${uid}-stem`;

  return (
    <svg
      viewBox="0 0 140 86"
      className="pendant-lamp-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={stemGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8d6a2b" />
          <stop offset="45%" stopColor="#f4dc9e" />
          <stop offset="100%" stopColor="#7a5820" />
        </linearGradient>

        <linearGradient id={shadeGradId} x1="0%" y1="15%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#6c4d1a" />
          <stop offset="28%" stopColor="#cfa75c" />
          <stop offset="52%" stopColor="#fbe8b6" />
          <stop offset="76%" stopColor="#b98e40" />
          <stop offset="100%" stopColor="#5d4114" />
        </linearGradient>

        <radialGradient id={rimGradId} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#fff7dc" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#f2c464" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#9c6e22" stopOpacity="0.25" />
        </radialGradient>

        <radialGradient id={bulbGradId} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#ffe79f" />
          <stop offset="100%" stopColor="#d99a38" />
        </radialGradient>
      </defs>

      {/* Ceiling Canopy & Brass Mount */}
      <rect x="52" y="0" width="36" height="6" rx="3" fill={`url(#${stemGradId})`} />
      <rect x="64" y="6" width="12" height="5" rx="2" fill={`url(#${stemGradId})`} />
      <rect x="68" y="11" width="4" height="17" fill={`url(#${stemGradId})`} />

      {/* Top Socket Collar */}
      <path
        d="M59 27h22l3 8H56l3-8Z"
        fill={`url(#${stemGradId})`}
        stroke="rgba(255,235,180,0.35)"
        strokeWidth="0.6"
      />

      {/* Sculpted Golden Shade */}
      <path
        d="M55 34 C46 42, 27 54, 19 67 L121 67 C113 54, 94 42, 85 34 Z"
        fill={`url(#${shadeGradId})`}
        stroke="rgba(255, 236, 184, 0.45)"
        strokeWidth="0.8"
      />

      {/* Inner Warm Illuminated Opening */}
      <ellipse cx="70" cy="67.5" rx="49.5" ry="7.5" fill={`url(#${rimGradId})`} />

      {/* Glowing Tungsten Bulb Core */}
      <circle cx="70" cy="70.5" r="7.2" fill={`url(#${bulbGradId})`} />
      <circle cx="70" cy="70.5" r="12" fill="#ffd97d" opacity="0.28" />
    </svg>
  );
}

export default function FooterPendantSocial() {
  const baseId = useId().replace(/:/g, '');
  const whatsAppHref = buildStudioWhatsAppHref({ page: 'home', section: 'contact' });

  const items = [
    {
      id: 'instagram',
      name: 'Instagram',
      sub: '@efive_studio',
      href: 'https://www.instagram.com/efive_studio/',
      ariaLabel: 'Follow Efive Studio on Instagram',
      icon: <InstagramSvg />,
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      sub: '+91 86900 20072',
      href: whatsAppHref,
      ariaLabel: 'Chat with Efive Studio on WhatsApp',
      icon: <WhatsAppSvg />,
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      sub: 'Efive Studio',
      href: 'https://www.linkedin.com/in/ar-abhimanyu-285158210/',
      ariaLabel: 'Connect with Efive Studio on LinkedIn',
      icon: <LinkedInSvg />,
    },
    {
      id: 'pinterest',
      name: 'Pinterest',
      sub: '@efivestudio',
      href: 'https://in.pinterest.com/efivestudio/',
      ariaLabel: 'Explore Efive Studio boards on Pinterest',
      icon: <PinterestSvg />,
    },
  ];

  return (
    <div className="footer-pendant-stage" aria-label="Efive Studio Social Media Showcase">
      <div className="footer-pendant-wall-texture" aria-hidden="true" />
      <div className="container footer-pendant-inner">
        <div className="footer-pendant-header">
          <span className="footer-pendant-eyebrow">Connect &amp; Follow</span>
          <h3 className="footer-pendant-title">
            Efive Studio <em>Social Channels</em>
          </h3>
        </div>

        <div className="pendant-ceiling-shell">
          <div className="pendant-ceiling-rail" aria-hidden="true" />
          <div className="pendant-grid">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`pendant-station pendant-station--${idx + 1}`}
              >
                <div className="pendant-light-beam" aria-hidden="true" />

                <div className="pendant-lamp-head">
                  <GoldenPendantLamp uid={`${baseId}-${item.id}`} />
                </div>

                <div className="pendant-pendulum">
                  <span className="pendant-cord" aria-hidden="true">
                    <span className="pendant-cord-clasp" />
                  </span>

                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.ariaLabel}
                    className={`pendant-social-box pendant-social-box--${item.id}`}
                  >
                    <span className="pendant-box-icon">{item.icon}</span>
                    <span className="pendant-box-name">{item.name}</span>
                    <span className="pendant-box-handle">{item.sub}</span>
                  </a>
                </div>

                <div className="pendant-floor-shadow" aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
