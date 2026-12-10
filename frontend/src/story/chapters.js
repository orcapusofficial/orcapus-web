/**
 * The story, as a list of chapters. Each chapter has a plate (HUD label), a
 * scroll length in vh, and a build(tl, ctx) that adds its tweens to the one
 * scrubbed master timeline. Timeline time is measured in vh of scroll, so a
 * chapter starting at `at` with length `len` covers [at, at + len].
 *
 * Every tween after the opening uses fromTo with immediateRender: false (via
 * `ft`), so building the timeline never disturbs the opening state and
 * scrubbing or jumping in either direction lands on exact values. Shape pairs
 * switch with tl.set at a moment where the old pair is fully mixed (mix = 1)
 * and the new one starts at mix = 0, which look identical.
 *
 * Adding a chapter = adding an entry here (plus its DOM copy in Story.jsx
 * and any new shape in src/world/shapes/). Each era should move differently:
 * dot-com explodes, AI dissolves, quantum is uncertainty that settles.
 */

import { worldState } from '../world/worldState';

const S = worldState;

const ft = (tl, target, from, to, at) => tl.fromTo(target, from, { ...to, immediateRender: false }, at);

/** Line-by-line reveal out of the clip mask. */
const reveal = (tl, targets, at, duration, stagger = 0) =>
  tl.fromTo(
    targets,
    { yPercent: 110, y: 0, skewY: 2 },
    { yPercent: 0, y: 0, skewY: 0, ease: 'power3.out', duration, stagger, immediateRender: false },
    at
  );

/** The previous era's copy steps out as the next era begins. */
const exitEra = (tl, q, n, at, duration) =>
  ft(tl, q(`.era-${n}`), { opacity: 0.35, y: 0 }, { opacity: 0, y: -24, ease: 'none', duration }, at);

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
    // DOT-COM: the explosion.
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
      tl.fromTo(q('.era-1 .era-title .ln-inner'), { yPercent: 110, y: 0, skewY: 2 }, { yPercent: 0, y: 0, skewY: 0, ease: 'power3.out', duration: d(0.13), stagger: d(0.02) }, p(0.04));

      // 20–55%: the bubble. Particles leave the Earth and build the skyline.
      tl.set(S, { from: 'earth', to: 'bubble', mix: 0 }, p(0.2));
      tl.to(S, { mix: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      tl.fromTo(S, { bubbleRise: 0.15 }, { bubbleRise: 1, ease: 'power1.out', duration: d(0.27) }, p(0.28));
      tl.fromTo(S, { noise: 0 }, { noise: 0.5, ease: 'none', duration: d(0.25) }, p(0.3));
      tl.to(S, { spinSpeed: 2, ease: 'none', duration: d(0.2) }, p(0.2));

      // 55–70%: it swells past its limit. Second line enters.
      tl.fromTo(S, { bubbleSwell: 1 }, { bubbleSwell: 1.3, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      tl.to(S, { noise: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      tl.fromTo(q('.era-1 .era-line .ln-inner'), { yPercent: 110, y: 0, skewY: 2 }, { yPercent: 0, y: 0, skewY: 0, ease: 'power3.out', duration: d(0.11) }, p(0.56));

      // 70–90%: the burst. The counter drops.
      tl.fromTo(S, { burst: 0 }, { burst: 1, ease: 'none', duration: d(0.2) }, p(0.7));
      tl.to(S, { noise: 0.12, ease: 'power2.out', duration: d(0.12) }, p(0.72));
      tl.to(S, { camDolly: 1.4, ease: 'none', duration: d(0.2) }, p(0.7));

      // 90–100%: a calm remnant remains. Copy steps back.
      tl.to(q('.era-1'), { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
  {
    // AI: the dissolve.
    id: 'era-2',
    anchor: 'era-2',
    plate: 'PL. II · 2022 — PRESENT',
    length: 280,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      // The bubble (burst = 1) is fully mixed in: switch to bubble → mesh.
      // A steep stagger gives each particle a short window, in aRand order:
      // the remnant (lowest aRand) reconnects first, then nodes appear one by one.
      tl.set(S, { plate: index, from: 'bubble', to: 'mesh', mix: 0, lag: 0.9 }, p(0));
      exitEra(tl, q, 1, p(0), d(0.08));

      // 0–20%: the remnant drifts up and reconnects. Title enters.
      ft(tl, S, { mix: 0 }, { mix: 0.15, ease: 'power1.inOut', duration: d(0.2) }, p(0));
      ft(tl, S, { noise: 0.12 }, { noise: 0.03, ease: 'none', duration: d(0.2) }, p(0));
      ft(tl, S, { camDolly: 1.4, camLookY: -0.3 }, { camDolly: 1.15, camLookY: -0.1, ease: 'power1.inOut', duration: d(0.25) }, p(0));
      ft(tl, S, { edgesCore: 0 }, { edgesCore: 1, ease: 'none', duration: d(0.1) }, p(0.1));
      reveal(tl, q('.era-2 .era-title .ln-inner'), p(0.06), d(0.12));

      // 20–55%: the mesh forms and inflates; nodes multiply; edges fade in; pulses run.
      ft(tl, S, { mix: 0.15 }, { mix: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      ft(tl, S, { edgesAll: 0 }, { edgesAll: 1, ease: 'none', duration: d(0.3) }, p(0.25));
      ft(tl, S, { meshScale: 0.85 }, { meshScale: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      ft(tl, S, { frenzy: 0 }, { frenzy: 0.15, ease: 'none', duration: d(0.35) }, p(0.2));

      // 55–70%: swells past its limit; pulses speed up into a frenzy. Second line.
      ft(tl, S, { meshScale: 1 }, { meshScale: 1.2, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      ft(tl, S, { frenzy: 0.15 }, { frenzy: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      reveal(tl, q('.era-2 .era-line .ln-inner'), p(0.56), d(0.11));

      // 70–90%: no explosion. Nodes drift away and dissolve; each edge snaps (with a
      // brief flash) as the first of its nodes starts to drift.
      ft(tl, S, { dissolve: 0 }, { dissolve: 1, ease: 'none', duration: d(0.2) }, p(0.7));
      ft(tl, S, { frenzy: 1 }, { frenzy: 0, ease: 'power2.out', duration: d(0.1) }, p(0.7));
      ft(tl, S, { meshScale: 1.2 }, { meshScale: 1, ease: 'power1.inOut', duration: d(0.2) }, p(0.7));

      // 90–100%: ~6% hold, calm and connected. Copy steps back.
      ft(tl, q('.era-2'), { opacity: 1 }, { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
  {
    // QUANTUM: uncertainty that settles.
    id: 'era-3',
    anchor: 'era-3',
    plate: 'PL. III · THE NEXT ERA',
    length: 280,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      // The mesh (dissolve = 1) is fully mixed in: switch to mesh → quantum.
      // The held nodes (lowest aRand) expand first.
      tl.set(S, { plate: index, from: 'mesh', to: 'quantum', mix: 0, lag: 0.55 }, p(0));
      exitEra(tl, q, 2, p(0), d(0.08));

      // 0–25%: the held nodes expand into the probability cloud. Title enters.
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'none', duration: d(0.25) }, p(0));
      ft(tl, S, { camDolly: 1.15, camLookY: -0.1 }, { camDolly: 1.05, camLookY: -0.15, ease: 'power1.inOut', duration: d(0.25) }, p(0));
      reveal(tl, q('.era-3 .era-title .ln-inner'), p(0.06), d(0.12));

      // 25–70%: superposition. Flicker, green shimmer, breathing, rings spin.
      ft(tl, S, { superpos: 0 }, { superpos: 1, ease: 'power1.in', duration: d(0.1) }, p(0.25));
      ft(tl, S, { breath: 0 }, { breath: 1, ease: 'none', duration: d(0.15) }, p(0.25));
      ft(tl, S, { ringSpeed: 0.3 }, { ringSpeed: 1, ease: 'none', duration: d(0.15) }, p(0.25));
      reveal(tl, q('.era-3 .era-line .ln-inner'), p(0.4), d(0.12));

      // 70–100%: the flicker settles; each particle keeps one position; the
      // cloud calms into a loose sphere (Chapter IV: back to the Earth, then the O).
      ft(tl, S, { superpos: 1 }, { superpos: 0, ease: 'power2.out', duration: d(0.06) }, p(0.7));
      ft(tl, S, { breath: 1 }, { breath: 0, ease: 'power1.out', duration: d(0.08) }, p(0.7));
      ft(tl, S, { ringSpeed: 1 }, { ringSpeed: 0.15, ease: 'power1.out', duration: d(0.15) }, p(0.7));
      tl.set(S, { from: 'quantum', to: 'sphere', mix: 0, lag: 0.4 }, p(0.76));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'none', duration: d(0.2) }, p(0.76));
      ft(tl, q('.era-3'), { opacity: 1 }, { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
];
