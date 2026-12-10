/**
 * Philosophy Component
 * Core values and mission
 */

import React from 'react';
import './Philosophy.css';

const Philosophy = () => {
  return (
    <section id="philosophy" className="philosophy section">
      <div className="container">
        <h2 className="section-title">Why We Exist</h2>
        <div className="philosophy-content">
          <p className="philosophy-text">
            Technology should serve humanity, not the other way around. We build with intention, 
            creating systems that last and products that matter. In a world of disposable software 
            and fleeting trends, we choose depth over hype, sustainability over speed.
          </p>
          <p className="philosophy-text">
            Our engineering is quiet but powerful. We believe in:
          </p>
          <div className="philosophy-principles" role="list">
            <div className="principle" role="listitem">
              <h3>Clarity</h3>
              <p>Simple, understandable solutions that solve real problems</p>
            </div>
            <div className="principle" role="listitem">
              <h3>Longevity</h3>
              <p>Building systems designed to evolve and endure</p>
            </div>
            <div className="principle" role="listitem">
              <h3>Purpose</h3>
              <p>Every line of code serves a human need</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Philosophy;
