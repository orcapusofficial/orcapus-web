/**
 * Lines
 * Renders text as lines, each in a clip mask (.ln > .ln-inner) for the
 * line-by-line reveal. A line is a list of segments; `em` segments use the
 * serif italic.
 */

import React from 'react';

const Lines = ({ lines, as: Tag = 'span', className = '' }) => (
  <Tag className={`lines ${className}`.trim()}>
    {lines.map((segments, i) => (
      <React.Fragment key={i}>
        <span className="ln">
          <span className="ln-inner">
            {segments.map((seg, j) =>
              seg.em ? <em key={j} className="serif">{seg.text}</em> : <React.Fragment key={j}>{seg.text}</React.Fragment>
            )}
          </span>
        </span>
        {i < lines.length - 1 ? ' ' : null}
      </React.Fragment>
    ))}
  </Tag>
);

export default Lines;
