/**
 * Products Component
 * Built from src/data/products.js: one card per real product.
 */

import React from 'react';
import ProductCard from './ProductCard';
import { products } from '../data/products';
import './Products.css';

const Products = () => {
  return (
    <section id="products" className="products section">
      <div className="container">
        <h2 className="section-label" data-reveal="fade">Products</h2>
        <ul className="products-grid">
          {products.map((p) => (
            <li key={p.id} data-reveal="fade">
              <ProductCard product={p} size="full" playOn="enter" tilt />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Products;
