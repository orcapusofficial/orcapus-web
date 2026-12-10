/**
 * About Component
 * End of the Earth-to-O sequence: the wordmark, then the existing About copy.
 */

import React from 'react';
import RevealHeading from './RevealHeading';
import './About.css';

const About = () => {
  return (
    <section id="about" className="about section">
      <div className="container">
        {/* TODO Phase 3/5: <Wordmark /> forms here at the end of the scroll sequence */}
        <div className="about-wordmark" aria-hidden="true" />

        <RevealHeading className="section-title" text="About Orcapus" />
        <div className="about-content">
          <p className="about-text" data-reveal="fade">
            We are a technology company rooted in thoughtful engineering and human-centric design. 
            At Orcapus, we don't chase trends but we build foundations. Our work spans scalable digital infrastructure, 
            intelligent platforms, and secured systems that prioritize clarity, longevity, and purpose.
          </p>
          <p className="about-text" data-reveal="fade">
            Every product we create is designed to solve real problems with elegant, maintainable solutions. 
            We believe that great technology should feel invisible, empowering people without overwhelming them.
          </p>
        </div>
      </div>
    </section>
  );
};

export default About;
