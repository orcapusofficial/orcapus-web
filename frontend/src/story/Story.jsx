/**
 * Story
 * The scroll film. The document is a sequence (chapters.js `segments`):
 * each run of pinned chapters is a spacer giving their scroll distance (plus
 * one viewport, with an anchor at each chapter start), and their copy lives
 * in a fixed stage over the particle world; the flow chapters (Contact and
 * the footer) are ordinary sections that scroll over the world. One scrubbed master timeline, built from
 * src/story/chapters.js, drives the world, the camera and the copy across
 * all of it: a flow chapter's length is its section's height, plus one
 * viewport when a pinned chapter follows (it scrolls fully off first).
 *
 * Timeline units are track units (1 = 1% of the viewport's height; on touch
 * screens a height frozen by motion/viewport.js, so the address bar never
 * changes them, re-measures the page or moves the reader). On resize (rotation, window height, width) and once the web
 * fonts are ready, the story's progress (0–1) is kept, the timeline and its
 * trigger are rebuilt, and the scroll is restored to the same progress.
 * Lenis and the opening intro run once.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isTouch } from '../motion/viewport';
import { gsap, ScrollTrigger } from '../motion/gsap';
import { chapters, segments, flowLength } from './chapters';
import { eras } from '../content/eras';
import { purpose } from '../content/purpose';
import { principles } from '../content/principles';
import { LOGO } from '../world/logoSpec';
import { getLenis, startSmoothScroll } from './scroll';
import { playOpeningIntro } from './openingIntro';
import Lines from './Lines';
import ProductImpact from './ProductImpact';
import ContactChapter from './ContactChapter';
import './Story.css';

// logo.png cropped to its ink (see world/logoSpec.js), as percentages of the box.
const LOGO_IMG_STYLE = {
  width: `${(LOGO.width / LOGO.cropW) * 100}%`,
  left: `${(-LOGO.crop[0] / LOGO.cropW) * 100}%`,
  top: `${(-LOGO.crop[1] / LOGO.cropH) * 100}%`,
};
const LOGO_ASPECT = { aspectRatio: `${LOGO.cropW} / ${LOGO.cropH}` };

// The first spacer's size in track units: it measures the unit in px.
const FIRST_RUN = segments[0].units;
const FLOW = { contact: ContactChapter };

/**
 * A kept place, in units into its chapter's new length. A flow section's top
 * stays where it was on screen while it is scrolling in (so its heading stays
 * in view); past that, and in pinned chapters, the fraction is kept.
 */
function placeIn({ index, units, length }, next) {
  const c = chapters[index];
  const enter = c.flow ? Math.min(100 - (chapters[index - 1]?.exit || 0), length, next) : 0;
  if (units <= enter) return units;
  return enter + ((units - enter) / Math.max(1e-6, length - enter)) * (next - enter);
}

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

/** Offset geometry (ignores transforms): viewport px for fixed elements. */
function boxOf(el) {
  let x = 0;
  let y = 0;
  for (let n = el; n; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight };
}

const Story = () => {
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const flightRef = useRef(null);
  const introRef = useRef(null);
  const stRef = useRef(null);
  const savedRef = useRef(null); // story position to restore after a rebuild
  const layoutRef = useRef(null); // { starts, lengths, total } of the current build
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

  // Rebuild (keeping the story's progress) when the layout changes.
  useEffect(() => {
    const unit = () => (trackRef.current ? trackRef.current.offsetHeight / FIRST_RUN : 0);
    // Keep the reader's place as (chapter, units into it): flow chapters
    // change length with the viewport, so raw progress could land elsewhere
    // (placeIn maps it onto the chapter's new length).
    const save = () => {
      const st = stRef.current;
      const L = layoutRef.current;
      if (savedRef.current !== null || !st || !L) return;
      const t = st.progress * L.total;
      let i = L.starts.length - 1;
      while (i > 0 && L.starts[i] > t) i--;
      savedRef.current = { index: i, units: Math.min(L.lengths[i], Math.max(0, t - L.starts[i])), length: L.lengths[i] };
    };
    let sig = `${window.innerWidth}|${unit().toFixed(2)}`;
    let timer;
    const rebuild = () => {
      save();
      setLayoutKey((k) => k + 1);
    };
    const onResize = () => {
      const next = `${window.innerWidth}|${unit().toFixed(2)}`;
      if (next === sig) return; // e.g. the mobile address bar: the units don't change
      save();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        sig = `${window.innerWidth}|${unit().toFixed(2)}`;
        rebuild();
      }, 180);
    };
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(rebuild);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // The master timeline.
  useLayoutEffect(() => {
    const root = rootRef.current;
    let gateCleanup = null;
    const ctx = gsap.context(() => {
      const q = (sel) => root.querySelectorAll(sel);
      const unitPx = trackRef.current.offsetHeight / FIRST_RUN;
      const lengths = chapters.map((c) => (c.flow ? flowLength(c, root.querySelector(c.flow).offsetHeight / unitPx) : c.length));
      const total = lengths.reduce((a, b) => a + b, 0);
      const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
      layoutRef.current = { starts, lengths, total };

      // The logo flight layer starts exactly over the Chapter IV logo.
      const flight = flightRef.current;
      const anchorBox = boxOf(root.querySelector('[data-world-anchor="logo"]'));
      Object.assign(flight.style, {
        left: `${anchorBox.left}px`,
        top: `${anchorBox.top}px`,
        width: `${anchorBox.width}px`,
      });
      const headerImg = document.querySelector('.header-logo img');
      const headerBox = headerImg ? boxOf(headerImg) : null;

      const tl = gsap.timeline({
        defaults: { overwrite: false },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${total * unitPx}`,
          // Touch: locked to the finger (native momentum is already smooth), so
          // the world, the badge, the fixed copy and the flow sections all move
          // on one clock. Wheel: a 0.4s trail.
          scrub: isTouch ? true : 0.4,
          onUpdate: (self) => {
            // Scrolling before the opening finishes completes it.
            const intro = introRef.current;
            if (self.progress > 0.002 && intro?.timeline.isActive()) intro.finish();
          },
        },
      });

      const purposeLines = paragraphLines(root);
      let at = 0;
      chapters.forEach((chapter, index) => {
        chapter.build?.(tl, { at, len: lengths[index], q, index, purposeLines, flight, anchorBox, headerImg, headerBox });
        at += lengths[index];
      });
      // Pin the timeline length to the full story even if the last tween ends early.
      tl.set({}, {}, total);

      // Land on the kept progress at once (no frames of the reverted start
      // state, no scrub sweep through earlier chapters).
      const st = tl.scrollTrigger;
      stRef.current = st;
      st.refresh();

      // On touch screens each stage layer is also force-hidden (visibility)
      // whenever the scroll position is outside the window its own tweens span
      // (from its first tween's start to its last tween's end; the Opening
      // from 0). At rest the timeline equals the scroll, and outside that
      // window the layer is already fully faded, so nothing changes there.
      // Desktop (Lenis-smoothed wheel scrolling) is left exactly as it was.
      if (isTouch) {
        const tweens = tl.getChildren(false, true, false);
        const gates = [...root.querySelectorAll('.story-stage > section')].map((el) => {
          let a = Infinity;
          let b = -Infinity;
          tweens.forEach((tw) => {
            if (!tw.targets().some((t) => t instanceof Element && el.contains(t))) return;
            a = Math.min(a, tw.startTime());
            b = Math.max(b, tw.endTime());
          });
          if (el.classList.contains('opening')) a = 0;
          return { el, a, b, on: null };
        }).filter((g) => g.b > g.a);
        const pxPerUnit = (st.end - st.start) / total;
        const apply = () => {
          const t = (st.scroll() - st.start) / pxPerUnit;
          gates.forEach((g) => {
            const on = t >= g.a - 0.5 && t <= g.b + 0.5;
            if (on === g.on) return;
            g.on = on;
            g.el.style.visibility = on ? '' : 'hidden';
          });
        };
        // Every frame, and on each window's own enter / leave (onToggle covers
        // onEnter, onLeave, onEnterBack and onLeaveBack).
        gsap.ticker.add(apply);
        gates.forEach((g) => {
          ScrollTrigger.create({
            start: st.start + g.a * pxPerUnit,
            end: st.start + g.b * pxPerUnit,
            onToggle: apply,
          });
        });
        apply();
        gateCleanup = () => {
          gsap.ticker.remove(apply);
          gates.forEach((g) => {
            g.el.style.visibility = '';
          });
        };
      }
      const kept = savedRef.current;
      savedRef.current = null;
      const saved = kept ? (starts[kept.index] + placeIn(kept, lengths[kept.index])) / total : null;
      if (saved !== null) {
        const y = st.start + saved * (st.end - st.start);
        const lenis = getLenis();
        if (lenis) {
          lenis.resize(); // it re-measures late: the old page length would clamp y
          lenis.scrollTo(y, { immediate: true, force: true });
        }
        else window.scrollTo(0, y);
        st.update();
      }
      tl.progress(saved ?? st.progress);
    }, rootRef);

    return () => {
      gateCleanup?.();
      ctx.revert();
    };
  }, [layoutKey]);

  useEffect(() => () => ScrollTrigger.getAll().forEach((st) => st.kill()), []);

  const words = purpose.text.split(' ');

  return (
    <div ref={rootRef} className="story">
      {segments.map((seg, i) => {
        if (seg.flow) {
          const Flow = FLOW[seg.flow.id];
          return (
            <div key={seg.flow.id} className="story-flow">
              <Flow />
            </div>
          );
        }
        let offset = 0;
        return (
          <div
            key={seg.pinned[0].id}
            ref={i === 0 ? trackRef : undefined}
            className="story-track"
            style={{ '--track': seg.units }}
          >
            {seg.pinned.map((c) => {
              const top = offset + (c.land || 0); // where its link lands
              offset += c.length;
              return <span key={c.anchor} id={c.anchor} className="story-anchor" style={{ '--at': top }} />;
            })}
          </div>
        );
      })}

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
              <a href="#products" className="button-primary">
                Explore Our Work
              </a>
            </div>
          </div>
        </section>

        {[1, 2, 3].map((n) => (
          <section
            key={n}
            className={`era era-${n}`}
            aria-labelledby={`era-${n}-title`}
            data-world-anchor={n === 1 ? 'era-1' : undefined}
          >
            <h2 id={`era-${n}-title`} className="display era-title">
              <Lines lines={eras[n].title} />
            </h2>
            <p className="era-line">
              <Lines lines={eras[n].line} />
            </p>
          </section>
        ))}

        <section className="purpose" aria-labelledby="purpose-title">
          <div className="purpose-logo" data-world-anchor="logo" style={LOGO_ASPECT}>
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

        <section className="principles" aria-label="Principles">
          <p className="principles-intro">
            <Lines lines={[[{ text: principles.intro }]]} />
          </p>
          <ul className="principles-list">
            {principles.items.map((p, i) => (
              <li key={p.title} className={`principle principle-${i + 1}`}>
                <h3 className="display principle-title">
                  <Lines lines={[[{ text: p.title }]]} />
                </h3>
                <p className="principle-text">{p.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="products-chapter" aria-labelledby="products-title">
          <div className="flow-inner">
            <h2 id="products-title" className="flow-title products-title" data-world-anchor="products-title">
              <Lines lines={[[{ text: 'Our Products' }]]} />
            </h2>
          </div>
        </section>
      </div>

      <ProductImpact />

      {createPortal(
        <div ref={flightRef} className="logo-flight" style={LOGO_ASPECT} aria-hidden="true">
          <img src={LOGO.src} alt="" style={LOGO_IMG_STYLE} />
        </div>,
        document.body
      )}
    </div>
  );
};

export default Story;
