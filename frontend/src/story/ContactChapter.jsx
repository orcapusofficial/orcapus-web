/**
 * Chapter VIII · Contact, then the footer. The contact section is the
 * existing components/Contact.jsx, unchanged (its submit logic POSTs JSON
 * { name, email, message } to /api/contact); only its styling is new here.
 * The footer's giant outlined ORCAPUS band drifts sideways endlessly (CSS);
 * scrolling nudges it a little faster.
 */
import React, { useEffect, useRef } from 'react';
import Contact from '../components/Contact';
import { getLenis } from './scroll';
import { useRevealOnEnter } from './useRevealOnEnter';

const ContactChapter = () => {
  const ref = useRef(null);
  const bandRef = useRef(null);
  useRevealOnEnter(ref, '.section-title, .contact-info, .contact-form, .footer-line');

  // Scroll speed briefly nudges the band's drift.
  useEffect(() => {
    let raf = 0;
    let rate = 1;
    const anim = () => bandRef.current?.getAnimations?.()[0];
    const settle = () => {
      rate += (1 - rate) * 0.06;
      const a = anim();
      if (a) a.playbackRate = rate;
      raf = Math.abs(rate - 1) > 0.01 ? requestAnimationFrame(settle) : 0;
    };
    const onScroll = (e) => {
      rate = Math.min(4, Math.max(rate, 1 + Math.abs(e.velocity || 0) * 0.12));
      if (!raf) raf = requestAnimationFrame(settle);
    };
    let off = null;
    const hook = () => {
      const lenis = getLenis();
      if (lenis) off = lenis.on('scroll', onScroll);
      else window.setTimeout(hook, 200);
    };
    hook();
    return () => {
      off?.();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="contact-chapter">
      <Contact />
      <footer className="site-footer">
        <div className="footer-band" aria-hidden="true">
          <div ref={bandRef} className="footer-band-track">
            <span>ORCAPUS</span>
            <span>ORCAPUS</span>
            <span>ORCAPUS</span>
            <span>ORCAPUS</span>
          </div>
        </div>
        <p className="footer-line readout">
          © 2026 Orcapus · Engineering Every Era ·{' '}
          <a href="mailto:contact@orcapus.com">contact@orcapus.com</a>
        </p>
      </footer>
    </div>
  );
};

export default ContactChapter;
