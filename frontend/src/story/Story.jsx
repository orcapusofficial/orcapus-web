/**
 * Story
 * The scroll film. A tall track provides scroll distance (one block per
 * chapter, with an anchor at each chapter start); the copy lives in a fixed
 * stage over the particle world. One scrubbed master timeline, built from
 * src/story/chapters.js, drives the world state, the camera and the copy.
 */

import React, { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '../motion/gsap';
import { chapters } from './chapters';
import { eras } from '../content/eras';
import { startSmoothScroll } from './scroll';
import { playOpeningIntro } from './openingIntro';
import Lines from './Lines';
import Hud from './Hud';
import './Story.css';

const TOTAL = chapters.reduce((sum, c) => sum + c.length, 0);

const Story = () => {
  const rootRef = useRef(null);
  const trackRef = useRef(null);

  useLayoutEffect(() => {
    const root = rootRef.current.ownerDocument.body;
    const stopScroll = startSmoothScroll();
    let intro;

    const ctx = gsap.context(() => {
      intro = playOpeningIntro(root);

      const q = (sel) => rootRef.current.querySelectorAll(sel);
      const tl = gsap.timeline({
        defaults: { overwrite: false },
        scrollTrigger: {
          trigger: trackRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            // Scrolling before the opening finishes completes it.
            if (self.progress > 0.002 && intro.timeline.isActive()) intro.finish();
          },
        },
      });

      let at = 0;
      chapters.forEach((chapter, index) => {
        chapter.build?.(tl, { at, len: chapter.length, q, index });
        at += chapter.length;
      });
      // Pin the timeline length to the full track even if the last tween ends early.
      tl.set({}, {}, TOTAL);
    }, rootRef);

    return () => {
      intro?.kill();
      ctx.revert();
      stopScroll();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, []);

  let offset = 0;
  const anchors = chapters.map((c) => {
    const top = offset;
    offset += c.length;
    return { id: c.anchor, top };
  });

  return (
    <div ref={rootRef} className="story">
      <div ref={trackRef} className="story-track" style={{ height: `${TOTAL + 100}vh` }}>
        {anchors.map((a) => (
          <span key={a.id} id={a.id} className="story-anchor" style={{ top: `${a.top}vh` }} />
        ))}
      </div>

      <div className="story-stage">
        <section className="opening" aria-label="Orcapus">
          <div className="opening-copy">
            <h1 className="display opening-title">
              <Lines lines={[[{ text: 'Engineering' }], [{ text: 'every', em: true }, { text: ' era.' }]]} />
            </h1>
            <p className="opening-sub">
              Building products through thoughtful technology, designed for humanity.
            </p>
            <div className="opening-actions">
              <a href="#prototype-end" className="button-primary">
                Explore Our Work
              </a>
            </div>
          </div>
        </section>

        {[1, 2, 3].map((n) => (
          <section key={n} className={`era era-${n}`} aria-labelledby={`era-${n}-title`}>
            <h2 id={`era-${n}-title`} className="display era-title">
              <Lines lines={eras[n].title} />
            </h2>
            <p className="era-line">
              <Lines lines={eras[n].line} />
            </p>
          </section>
        ))}
      </div>

      <Hud plates={chapters.map((c) => c.plate)} />

      <section id="prototype-end" className="prototype-end">
        <p className="readout">Prototype ends · Chapter IV next</p>
      </section>
    </div>
  );
};

export default Story;
