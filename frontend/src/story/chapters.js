/**
 * The story, as a list of chapters. Each chapter has a plate (HUD label), a
 * scroll length in vh, and a build(tl, ctx) that adds its tweens to the one
 * scrubbed master timeline. Timeline time is measured in vh of scroll, so a
 * chapter starting at `at` with length `len` covers [at, at + len].
 *
 * Adding a chapter = adding an entry here (plus its DOM copy in Story.jsx
 * and any new shape in src/world/shapes/).
 */

import { worldState } from '../world/worldState';

const S = worldState;

export const chapters = [
  {
    id: 'opening',
    anchor: 'top',
    plate: 'PL. 00 · THE PRESENT',
    length: 80,
    build(tl, { at, len, q }) {
      const p = (f) => at + len * f;
      // The hero copy drifts up and fades as the story starts.
      tl.fromTo(q('.opening-copy'), { opacity: 1, y: 0 }, { opacity: 0, y: -48, ease: 'none', duration: len * 0.6 }, p(0.4));
    },
  },
  {
    id: 'era-1',
    anchor: 'era-1',
    plate: 'PL. I · 1995 — 2001',
    length: 260,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index }, p(0));

      // 0–20%: camera pulls back, the Earth spins up, the title enters.
      tl.fromTo(S, { camDolly: 1, spinSpeed: 1, camLookY: 0 }, { camDolly: 1.25, spinSpeed: 5, camLookY: -0.3, ease: 'none', duration: d(0.2) }, p(0));
      tl.fromTo(q('.era-1 .era-title .ln-inner'), { yPercent: 110, y: 0, skewY: 2 }, { yPercent: 0, skewY: 0, ease: 'power3.out', duration: d(0.13), stagger: d(0.02) }, p(0.04));

      // 20–55%: the bubble. Particles leave the Earth and build the skyline.
      tl.set(S, { from: 'earth', to: 'bubble', mix: 0 }, p(0.2));
      tl.to(S, { mix: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      tl.fromTo(S, { bubbleRise: 0.15 }, { bubbleRise: 1, ease: 'power1.out', duration: d(0.27) }, p(0.28));
      tl.fromTo(S, { noise: 0 }, { noise: 0.5, ease: 'none', duration: d(0.25) }, p(0.3));
      tl.to(S, { spinSpeed: 2, ease: 'none', duration: d(0.2) }, p(0.2));

      // 55–70%: it swells past its limit. Second line enters.
      tl.fromTo(S, { bubbleSwell: 1 }, { bubbleSwell: 1.3, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      tl.to(S, { noise: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      tl.fromTo(q('.era-1 .era-line .ln-inner'), { yPercent: 110, y: 0, skewY: 2 }, { yPercent: 0, skewY: 0, ease: 'power3.out', duration: d(0.11) }, p(0.56));

      // 70–90%: the burst. The counter drops.
      tl.fromTo(S, { burst: 0 }, { burst: 1, ease: 'none', duration: d(0.2) }, p(0.7));
      tl.to(S, { noise: 0.12, ease: 'power2.out', duration: d(0.12) }, p(0.72));
      tl.to(S, { camDolly: 1.4, ease: 'none', duration: d(0.2) }, p(0.7));

      // 90–100%: a calm remnant remains. Copy steps back.
      tl.to(q('.era-1'), { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
];
