/**
 * Building Component
 * Current projects and initiatives
 */

import React from 'react';
import RevealHeading from './RevealHeading';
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
        <div className="building-layout">
          <div className="building-aside">
            <RevealHeading className="section-title" text="What We're Building" />
            <p className="building-intro" data-reveal="fade">
              Current initiatives and explorations in thoughtful technology:
            </p>
          </div>
          <div className="building-content">
            <ol className="numbered-list" data-reveal-list>
              {projects.map((project, index) => (
                <li key={index} className="numbered-item building-item" data-reveal-item>
                  <span className="numbered-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="numbered-title">{project}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Building;
