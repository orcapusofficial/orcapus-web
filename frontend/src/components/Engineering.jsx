/**
 * Engineering Component
 * Showcase of engineering capabilities
 */

import React from 'react';
import RevealHeading from './RevealHeading';
import './Engineering.css';

const Engineering = () => {
  const capabilities = [
    {
      title: 'Adaptive Intelligence Pipelines',
      description: 'Scalable architectures, distributed systems, and robust APIs built for reliability and performance.'
    },
    {
      title: 'Scalable Distributed Systems',
      description: 'End-to-end product development from concept to deployment, focused on user needs and business value.'
    },
    {
      title: 'Automation & Orchestration Layers',
      description: 'Machine learning solutions and intelligent automation that enhance human capabilities.'
    },
    {
      title: 'Security-First System Foundations',
      description: 'Building the infrastructure and tools that empower developers to work more efficiently.'
    },
    {
      title: 'Real-Time Communication & Sync Engines',
      description: 'Building the infrastructure and tools that empower developers to work more efficiently.'
    }
  ];

  return (
    <section id="engineering" className="engineering section">
      <div className="container container--wide">
        <RevealHeading className="section-title" text="What We Engineer" />
        <ol className="numbered-list" data-reveal-list>
          {capabilities.map((capability, index) => (
            <li key={index} className="numbered-item engineering-item" data-reveal-item>
              <span className="numbered-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="numbered-title">{capability.title}</h3>
              <p className="numbered-description">{capability.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default Engineering;
