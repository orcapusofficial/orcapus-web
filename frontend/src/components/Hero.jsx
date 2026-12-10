/**
 * Hero Component
 * One viewport: rotating globe (right of centre, cropped by the right edge),
 * headline stack (bottom-left), compact product card (bottom-right).
 */

import React from 'react';
import Globe from './Globe';
import ProductCard from './ProductCard';
import { products } from '../data/products';
import './Hero.css';

const Hero = () => {
  const featured = products[0];

  return (
    <section id="top" className="hero">
      <div className="hero-stage" aria-hidden="true">
        <div className="hero-globe" data-load="globe">
          <Globe />
        </div>
      </div>

      <div className="hero-inner">
        <div className="hero-copy">
          <h1 className="hero-title">
            <span className="line"><span className="line-inner">Engineering</span></span>{' '}
            <span className="line"><span className="line-inner">Every Era</span></span>
          </h1>
          <p className="hero-description" data-load="body">
            Building products through thoughtful technology, designed for humanity.
          </p>
          <div className="hero-actions" data-load="actions">
            <a href="#products" className="button-primary hero-cta">
              Explore Our Work
            </a>
          </div>
        </div>

        {featured && (
          <div className="hero-card" data-load="card">
            <ProductCard product={featured} size="compact" playOn="hero" />
          </div>
        )}
      </div>
    </section>
  );
};

export default Hero;
