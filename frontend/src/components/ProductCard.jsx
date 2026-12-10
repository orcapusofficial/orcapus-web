/**
 * ProductCard
 * A product in its own brand: brand colour background and the real logo
 * assets laid out as the product's lockup. The whole card is the link.
 *
 * size: 'compact' (hero) | 'full' (Products section)
 * Motion (the product's launch animation) is added in Phase 5.
 */

import React from 'react';
import './ProductCard.css';

const ProductCard = ({ product, size = 'full', className = '' }) => {
  const { name, url, brandColor, logo } = product;
  const { mark, text, layout } = logo;

  const style = {
    '--brand': brandColor,
    '--mark-ar': mark.width / mark.height,
    '--text-ar': text.width / text.height,
    '--text-x': layout.textX,
    '--text-y': layout.textY,
    '--text-h': layout.textHeight,
  };

  return (
    <a
      href={url}
      className={`product-card product-card--${size} ${className}`.trim()}
      style={style}
      aria-label={name}
    >
      <span className="product-lockup" aria-hidden="true">
        <img className="product-mark" src={mark.src} width={mark.width} height={mark.height} alt="" />
        <span className="product-text-clip">
          <img className="product-text" src={text.src} width={text.width} height={text.height} alt="" />
        </span>
      </span>
    </a>
  );
};

export default ProductCard;
