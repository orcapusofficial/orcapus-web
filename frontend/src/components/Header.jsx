/**
 * Header Component
 * Fixed header: logo mark, section nav, Contact pill.
 * Under 620px the nav collapses into a glass dropdown.
 */

import React, { useEffect, useRef, useState } from 'react';
import './Header.css';

// Prototype: chapters for these aren't built yet, so every link goes to the
// prototype-end marker. Point them at their chapter anchors as chapters land.
const PROTOTYPE_END = '#prototype-end';
const links = [
  { href: PROTOTYPE_END, label: 'About' },
  { href: PROTOTYPE_END, label: 'Products' },
  { href: PROTOTYPE_END, label: 'Engineering' },
  { href: PROTOTYPE_END, label: 'Philosophy' },
];

const Header = () => {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef(null);
  const menuRef = useRef(null);
  const firstLinkRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    firstLinkRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (e) => {
      if (menuRef.current?.contains(e.target) || toggleRef.current?.contains(e.target)) return;
      setOpen(false);
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  // Transparent over the hero; a blurred dark glass bar once past 40px.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 40);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Close the dropdown if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 620px)');
    const onChange = (e) => e.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="header-inner">
        <a href="#top" className="header-logo" aria-label="Orcapus, back to top" data-load="logo">
          {/* TODO Phase 3: replace with <LogoMark /> */}
          <img src="/favicon-32.png" width="28" height="28" alt="" />
        </a>

        <nav className="header-nav" aria-label="Primary">
          <ul>
            {links.map((l) => (
              <li key={l.label} data-load="nav">
                <a href={l.href} className="nav-link">{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <a href={PROTOTYPE_END} className="button-primary header-contact" data-load="contact">Contact</a>
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle glass"
            data-load="contact"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="menu-toggle-bar" aria-hidden="true" />
            <span className="menu-toggle-bar" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mobile-menu" ref={menuRef} className="mobile-menu glass" hidden={!open}>
        <ul>
          {links.map((l, i) => (
            <li key={l.label}>
              <a
                ref={i === 0 ? firstLinkRef : undefined}
                href={l.href}
                className="mobile-link"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
};

export default Header;
