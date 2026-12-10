/**
 * Contact, then the footer line. The contact section is the
 * existing components/Contact.jsx, unchanged (its submit logic POSTs JSON
 * { name, email, message } to /api/contact); only its styling is new here.
 * The footer is full width and always visible (no reveal: at the page end it
 * sits below any reveal trigger line); its line sits in a centred container, one line
 * on desktop, stacked centred lines on phones.
 */
import React, { useRef } from 'react';
import Contact from '../components/Contact';
import { useRevealOnEnter } from './useRevealOnEnter';

const ContactChapter = () => {
  const ref = useRef(null);
  useRevealOnEnter(ref, '.section-title, .contact-info, .contact-form');

  return (
    <div ref={ref} className="contact-chapter">
      <Contact />
      <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-line readout">
            <span>© 2026 Orcapus</span>
            <span className="footer-sep" aria-hidden="true"> · </span>
            <span>Engineering Every Era</span>
            <span className="footer-sep" aria-hidden="true"> · </span>
            <a href="mailto:contact@orcapus.com">contact@orcapus.com</a>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default ContactChapter;
