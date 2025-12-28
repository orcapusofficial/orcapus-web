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
          <ul className="building-list">
            {projects.map((project, index) => (
              <li 
                key={index} 
                className="building-item"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <span className="building-marker">→</span>
                {project}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Building;
