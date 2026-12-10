/**
 * Footer Component
 * Site footer with company information
 */

import React from 'react';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      {/* TODO: privacy / terms links once those pages exist */}
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <p className="footer-copyright">
              © 2026 Orcapus
            </p>
          </div>
          
          <div className="footer-section">
            <p className="footer-slogan">Engineering Every Era</p>
          </div>
          
          <div className="footer-section">
            <a href="mailto:contact@orcapus.com" className="footer-email">
              contact@orcapus.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
