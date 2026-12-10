/**
 * Hero Component
 * One viewport: globe (right of centre), headline stack (bottom-left),
 * compact product card (bottom-right).
 */

import React from 'react';
import ProductCard from './ProductCard';
import { products } from '../data/products';
import './Hero.css';

const Hero = () => {
  const featured = products[0];

  return (
    <section id="top" className="hero">
      {/* TODO Phase 4: <Globe /> renders here */}
      <div className="hero-globe" aria-hidden="true" />

      <div className="hero-inner">
        <div className="hero-copy">
          <h1 className="hero-title">
            <span className="line"><span className="line-inner">Engineering</span></span>{' '}
            <span className="line"><span className="line-inner">Every Era</span></span>
          </h1>
          <p className="hero-description">
            Building products through thoughtful technology, designed for humanity.
          </p>
          <div className="hero-actions">
            <a href="#products" className="button-primary hero-cta">
              Explore Our Work
            </a>
          </div>
        </div>

        {featured && (
          <ProductCard product={featured} size="compact" className="hero-card" />
        )}
      </div>
    </section>
  );
};

export default Hero;
