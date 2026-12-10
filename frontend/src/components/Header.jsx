/**
 * Header Component
 * Fixed header: logo mark, section nav, Contact pill.
 * Under 620px the nav collapses into a glass dropdown.
 */

import React, { useEffect, useRef, useState } from 'react';
import { scrollToTarget } from '../story/scroll';
import './Header.css';

// Each link lands at its chapter's start. Pinned chapters start at an anchor
// in the scroll track; Engineering and Contact are normal sections, so they
// land below the header.
const links = [
  { href: '#about', label: 'About' }, // IV · Why We Exist
  { href: '#products', label: 'Products' }, // Our Products
  { href: '#engineering', label: 'Engineering', flow: true }, // What We Engineer
  { href: '#philosophy', label: 'Principles' }, // Principles
];
const CONTACT = { href: '#contact', flow: true }; // Contact

const go = (e, link) => {
  if (e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  e.stopPropagation(); // Lenis's own anchor handling would scroll without the offset
  const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
  // Flow sections land below the header; pinned chapters 2px past their start,
  // so the chapter (and its plate) has begun.
  // (Lenis already honours a section's own scroll-margin-top: count it once.)
  const el = document.querySelector(link.href);
  const margin = el ? parseFloat(getComputedStyle(el).scrollMarginTop) || 0 : 0;
  scrollToTarget(link.href, { offset: link.flow ? margin - header : 2 });
  if (window.history?.replaceState) window.history.replaceState(null, '', link.href);
};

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
                <a href={l.href} className="nav-link" onClick={(e) => go(e, l)}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <a href={CONTACT.href} className="button-primary header-contact" data-load="contact" onClick={(e) => go(e, CONTACT)}>Contact</a>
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
                onClick={(e) => {
                  setOpen(false);
                  go(e, l);
                }}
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
