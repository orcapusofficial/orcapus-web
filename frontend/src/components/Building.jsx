/**
 * Building Component
 * Current projects and initiatives
 */

import React from 'react';
import './Building.css';

const Building = () => {
  const projects = [
    'Adaptive Intelligence Systems',
    'Scalable Digital Infrastructure',
    'Thoughtful Automation',
    'Secure-by-Design Architecture',
    'Real-time collaboration systems'
  ];

  return (
    <section className="building section">
      <div className="container">
        <h2 className="section-title">What We're Building</h2>
        <div className="building-content">
          <p className="building-intro">
            Current initiatives and explorations in thoughtful technology:
          </p>
          <ol className="numbered-list">
            {projects.map((project, index) => (
              <li key={index} className="numbered-item building-item">
                <span className="numbered-index" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="numbered-title">{project}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Building;
