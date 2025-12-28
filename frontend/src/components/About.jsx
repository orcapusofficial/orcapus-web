/**
 * About Component
 * Company philosophy and mission statement
 */

import React from 'react';
import './About.css';

const About = () => {
  return (
    <section className="about section">
      <div className="container">
        <h2 className="section-title">About Orcapus</h2>
        <div className="about-content">
          <p className="about-text">
            We are a technology company rooted in thoughtful engineering and human-centric design. 
            At Orcapus, we don't chase trends but we build foundations. Our work spans scalable digital infrastructure, 
            intelligent platforms, and secured systems that prioritize clarity, longevity, and purpose.
          </p>
          <p className="about-text">
            Every product we create is designed to solve real problems with elegant, maintainable solutions. 
            We believe that great technology should feel invisible, empowering people without overwhelming them.
          </p>
        </div>
      </div>
    </section>
  );
};

export default About;
