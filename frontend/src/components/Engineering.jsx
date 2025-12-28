/**
 * Engineering Component
 * Showcase of engineering capabilities
 */

import React from 'react';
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
    <section className="engineering section">
      <div className="container">
        <h2 className="section-title">What We Engineer</h2>
        <div className="engineering-grid">
          {capabilities.map((capability, index) => (
            <div 
              key={index} 
              className="engineering-card"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <h3 className="engineering-card-title">{capability.title}</h3>
              <p className="engineering-card-description">{capability.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Engineering;
