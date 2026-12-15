import { useState, useEffect, useRef } from 'react';

const WHATSAPP_NUMBER = '918690020072';
const WHATSAPP_PREFILL =
  'Hello Efive Studio, I have a query regarding architecture, interior design, or Vastu consultancy.';
const WHATSAPP_HREF = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_PREFILL)}`;

export default function WhatsAppFloat({ hidden = false }) {
  const [scrollNudgeY, setScrollNudgeY] = useState(0);
  const lastYRef = useRef(0);
  const settleTimerRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (hidden || typeof window === 'undefined') return undefined;
    lastYRef.current = window.scrollY;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const onScroll = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        const y = window.scrollY;
        const delta = y - lastYRef.current;
        lastYRef.current = y;

        if (Math.abs(delta) > 1) {
          const nudge = Math.max(-10, Math.min(10, Math.round(delta * 0.25)));
          setScrollNudgeY(nudge);
        }

        if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = window.setTimeout(() => {
          setScrollNudgeY(0);
        }, 160);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, [hidden]);

  if (hidden) return null;

  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-float"
      aria-label="Chat on WhatsApp (+91 86900 20072)"
      style={{ '--wa-scroll-y': `${scrollNudgeY}px` }}
    >
      <span className="whatsapp-float-tooltip" aria-hidden="true">
        Chat on WhatsApp
      </span>
      <svg
        className="whatsapp-float-icon"
        viewBox="0 0 32 32"
        width="28"
        height="28"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M16 3C8.82 3 3 8.82 3 16c0 2.31.61 4.56 1.76 6.55L3 29l6.63-1.73A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm0 23.62c-2.02 0-4-.54-5.73-1.57l-.41-.24-3.93 1.03 1.05-3.83-.27-.43A10.56 10.56 0 0 1 5.38 16C5.38 10.14 10.14 5.38 16 5.38S26.62 10.14 26.62 16 21.86 26.62 16 26.62zm5.82-7.93c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.19.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.58-.94-.84-1.58-1.88-1.77-2.2-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.21 2.01.13.61-.09 1.88-.77 2.15-1.51.26-.74.26-1.38.18-1.51-.08-.13-.29-.21-.61-.37z" />
      </svg>
    </a>
  );
}
