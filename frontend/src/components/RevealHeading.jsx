/**
 * RevealHeading
 * Renders the heading text unchanged, with each word in a clip mask so the
 * reveal can raise it line by line (see motion/reveals.js).
 */

import React from 'react';

const RevealHeading = ({ as: Tag = 'h2', text, className = '', id }) => {
  const words = text.split(' ');
  return (
    <Tag id={id} className={`reveal-heading ${className}`.trim()} data-reveal="lines">
      {words.map((word, i) => (
        <React.Fragment key={i}>
          <span className="rl-mask"><span className="rl-word">{word}</span></span>
          {i < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </Tag>
  );
};

export default RevealHeading;
