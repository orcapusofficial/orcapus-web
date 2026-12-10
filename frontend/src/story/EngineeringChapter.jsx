/**
 * Chapter VII · What We Engineer (and What We're Building). A content section
 * that scrolls normally over the dim data-stream world. Rows are readouts:
 * index ── TITLE (Geist Mono) with the description in General Sans.
 * Copy is word for word from the earlier Engineering / Building sections.
 */
import React, { useRef } from 'react';
import { engineering, building } from '../content/engineering';
import { useRevealOnEnter } from './useRevealOnEnter';

const pad2 = (n) => String(n).padStart(2, '0');

const Row = ({ i, title, description, as: Title = 'h3' }) => (
  <li className="row" data-reveal-row>
    <span className="row-index" aria-hidden="true">
      {pad2(i + 1)}
      <span className="row-dash" />
    </span>
    <Title className="row-title">{title}</Title>
    {description ? <p className="row-desc">{description}</p> : null}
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

        <div className="flow-group">
          <h2 className="flow-title" data-reveal-block>
            {building.title}
          </h2>
          <p className="flow-intro" data-reveal-block>
            {building.intro}
          </p>
          <ol className="rows rows--simple">
            {building.projects.map((title, i) => (
              <Row key={title} i={i} title={title} as="span" />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default EngineeringChapter;
