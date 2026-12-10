/**
 * Chapter VII · What We Engineer. A content section that scrolls normally
 * over the dim data-stream world. Rows are readouts: index, then TITLE
 * (Geist Mono), with the description in General Sans.
 * Copy is word for word from the earlier Engineering section.
 */
import React, { useRef } from 'react';
import { engineering } from '../content/engineering';
import { useRevealOnEnter } from './useRevealOnEnter';

const pad2 = (n) => String(n).padStart(2, '0');

const Row = ({ i, title, description }) => (
  <li className="row" data-reveal-row>
    <span className="row-index" aria-hidden="true">
      {pad2(i + 1)}
    </span>
    <h3 className="row-title">{title}</h3>
    <p className="row-desc">{description}</p>
  </li>
);

const EngineeringChapter = () => {
  const ref = useRef(null);
  useRevealOnEnter(ref, '[data-reveal-row], [data-reveal-block]');

  return (
    <section ref={ref} id="engineering" className="chapter-flow engineering-chapter" aria-labelledby="engineering-title">
      <div className="flow-inner">
        <h2 id="engineering-title" className="flow-title" data-reveal-block>
          {engineering.title}
        </h2>
        <ol className="rows">
          {engineering.capabilities.map((c, i) => (
            <Row key={c.title} i={i} title={c.title} description={c.description} />
          ))}
        </ol>
      </div>
    </section>
  );
};

export default EngineeringChapter;
