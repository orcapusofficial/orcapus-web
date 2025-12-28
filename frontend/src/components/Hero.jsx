/**
 * Hero Component
 * Main landing section with logo, slogan, and CTA
 */

import React from 'react';
import './Hero.css';

const Hero = () => {
  const scrollToContent = () => {
    const aboutSection = document.querySelector('.about');
    aboutSection?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero">
      {/* Video Background */}
      <video 
        className="hero-video-background"
        autoPlay 
        loop 
        muted 
        playsInline
      >
        <source src="/earth-video.mp4" type="video/mp4" />
      </video>
      
      <div className="hero-content">
        <div className="hero-logo">
          <img src="/logo.png" alt="Orcapus Logo" className="logo-image" />
        </div>
        <p className="hero-slogan">Engineering Every Era</p>
        <p className="hero-description">
          Building products through thoughtful technology, designed for humanity.
        </p>
        
        <button className="button-primary hero-cta" onClick={scrollToContent}>
          Explore Our Work
        </button>
      </div>
    </section>
  );
};

export default Hero;
