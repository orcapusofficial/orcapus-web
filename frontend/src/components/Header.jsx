/**
 * Header Component
 * Fixed header: logo mark, section nav, Contact pill.
 * Under 620px the nav collapses into a glass dropdown.
 */

import React, { useEffect, useRef, useState } from 'react';
import './Header.css';

const links = [
  { href: '#about', label: 'About' },
  { href: '#products', label: 'Products' },
  { href: '#engineering', label: 'Engineering' },
  { href: '#philosophy', label: 'Philosophy' },
];

const Header = () => {
  const [open, setOpen] = useState(false);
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

  // Close the dropdown if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 620px)');
    const onChange = (e) => e.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <header className="site-header">
      <div className="header-inner">
        <a href="#top" className="header-logo" aria-label="Orcapus, back to top">
          {/* TODO Phase 3: replace with <LogoMark /> */}
          <img src="/favicon-32.png" width="28" height="28" alt="" />
        </a>

        <nav className="header-nav" aria-label="Primary">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="nav-link">{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <a href="#contact" className="button-primary header-contact">Contact</a>
          <button
            ref={toggleRef}
            type="button"
            className="menu-toggle glass"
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
            <li key={l.href}>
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
