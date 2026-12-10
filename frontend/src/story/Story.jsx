/**
 * Story
 * The scroll film. A tall track provides scroll distance (one block per
 * chapter, with an anchor at each chapter start); the copy lives in a fixed
 * stage over the particle world. One scrubbed master timeline, built from
 * src/story/chapters.js, drives the world state, the camera and the copy.
 *
 * The master timeline is rebuilt when the viewport width changes (and once
 * the web fonts are ready), because the Chapter IV paragraph is revealed line
 * by line and its line breaks depend on the width. Lenis and the opening
 * intro run once.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../motion/gsap';
import { chapters } from './chapters';
import { eras } from '../content/eras';
import { purpose } from '../content/purpose';
import { LOGO } from '../world/logoSpec';
import { startSmoothScroll } from './scroll';
import { playOpeningIntro } from './openingIntro';
import Lines from './Lines';
import Hud from './Hud';
import './Story.css';

const TOTAL = chapters.reduce((sum, c) => sum + c.length, 0);

// logo.png cropped to its ink (see world/logoSpec.js), as percentages of the box.
const LOGO_IMG_STYLE = {
  width: `${(LOGO.width / LOGO.cropW) * 100}%`,
  left: `${(-LOGO.crop[0] / LOGO.cropW) * 100}%`,
  top: `${(-LOGO.crop[1] / LOGO.cropH) * 100}%`,
};

/** Groups the paragraph's word masks into visual lines (by vertical position). */
function paragraphLines(root) {
  const lines = [];
  let lastTop = null;
  root.querySelectorAll('.purpose-text .wm').forEach((wm) => {
    const top = Math.round(wm.offsetTop);
    if (lastTop === null || Math.abs(top - lastTop) > 4) {
      lines.push([]);
      lastTop = top;
    }
    lines[lines.length - 1].push(wm.firstElementChild);
  });
  return lines;
}

const Story = () => {
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const introRef = useRef(null);
  const [layoutKey, setLayoutKey] = useState(0);

  // Smooth scroll and the opening intro: once.
  useLayoutEffect(() => {
    const stopScroll = startSmoothScroll();
    const ctx = gsap.context(() => {
      introRef.current = playOpeningIntro(rootRef.current.ownerDocument.body);
    });
    return () => {
      introRef.current?.kill();
      ctx.revert();
      stopScroll();
    };
  }, []);

  // Rebuild the timeline when the width changes, and once fonts are ready.
  useEffect(() => {
    let width = window.innerWidth;
    let timer;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (window.innerWidth !== width) {
          width = window.innerWidth;
          setLayoutKey((k) => k + 1);
        }
      }, 200);
    };
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(() => setLayoutKey((k) => k + 1));
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // The master timeline.
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = (sel) => rootRef.current.querySelectorAll(sel);
      const tl = gsap.timeline({
        defaults: { overwrite: false },
        scrollTrigger: {
          trigger: trackRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.3,
          onUpdate: (self) => {
            // Scrolling before the opening finishes completes it.
            const intro = introRef.current;
            if (self.progress > 0.002 && intro?.timeline.isActive()) intro.finish();
          },
        },
      });

      const purposeLines = paragraphLines(rootRef.current);
      let at = 0;
      chapters.forEach((chapter, index) => {
        chapter.build?.(tl, { at, len: chapter.length, q, index, purposeLines });
        at += chapter.length;
      });
      // Pin the timeline length to the full track even if the last tween ends early.
      tl.set({}, {}, TOTAL);
      // On a rebuild, land on the current scroll position at once (no frames
      // of the reverted start state, no scrub sweep through earlier chapters).
      tl.scrollTrigger.refresh();
      tl.progress(tl.scrollTrigger.progress);
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, [layoutKey]);

  useEffect(() => () => ScrollTrigger.getAll().forEach((st) => st.kill()), []);

  let offset = 0;
  const anchors = chapters.map((c) => {
    const top = offset;
    offset += c.length;
    return { id: c.anchor, top };
  });

  const words = purpose.text.split(' ');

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

        <section className="purpose" aria-labelledby="purpose-title">
          <div className="purpose-logo" data-world-anchor="logo" style={{ aspectRatio: `${LOGO.cropW} / ${LOGO.cropH}` }}>
            <img src={LOGO.src} alt="Orcapus" className="purpose-logo-img" style={LOGO_IMG_STYLE} />
          </div>
          <div className="purpose-copy">
            <h2 id="purpose-title" className="purpose-title">
              <Lines lines={[[{ text: purpose.title }]]} />
            </h2>
            <p className="purpose-text">
              {words.map((w, i) => (
                <React.Fragment key={i}>
                  <span className="wm">
                    <span className="wi">{w}</span>
                  </span>
                  {i < words.length - 1 ? ' ' : null}
                </React.Fragment>
              ))}
            </p>
          </div>
        </section>
      </div>

      <Hud plates={chapters.map((c) => c.plate)} />

      <section id="prototype-end" className="prototype-end">
        <p className="readout">Prototype ends · Chapter V next</p>
      </section>
    </div>
  );
};

export default Story;
