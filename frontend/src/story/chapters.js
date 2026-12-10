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
 * No dead holds: every stretch of scroll moves something (at least a slow
 * camera drift).
 *
 * Adding a chapter = adding an entry here (plus its DOM copy in Story.jsx
 * and any new shape in src/world/shapes/). Each era should move differently:
 * dot-com explodes, AI dissolves, quantum is uncertainty that settles.
 */

import { worldState } from '../world/worldState';

const S = worldState;

const ft = (tl, target, from, to, at) => tl.fromTo(target, from, { ...to, immediateRender: false }, at);

/** Line-by-line reveal out of the clip mask. (y: 0 in both: GSAP reads the CSS translateY(110%) as px.) */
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
    length: 100,
    build(tl, { at, len, q }) {
      const p = (f) => at + len * f;
      // The hero copy drifts up and fades; the camera starts to ease back.
      tl.fromTo(q('.opening-copy'), { opacity: 1, y: 0 }, { opacity: 0, y: -48, ease: 'none', duration: len * 0.6 }, p(0.1));
      ft(tl, S, { camDolly: 1 }, { camDolly: 1.04, ease: 'none', duration: len }, p(0));
    },
  },
  {
    // DOT-COM: the explosion.
    id: 'era-1',
    anchor: 'era-1',
    plate: 'PL. I · 1995 — 2001',
    length: 140,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index, from: 'earth', to: 'dotcom', mix: 0, lag: 0.45 }, p(0));

      // 0–20%: particles leave the Earth and form a giant glowing ".com".
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.2) }, p(0));
      ft(tl, S, { camDolly: 1.04, camLookY: 0, spinSpeed: 1 }, { camDolly: 1.25, camLookY: -0.3, spinSpeed: 3, ease: 'none', duration: d(0.2) }, p(0));
      reveal(tl, q('.era-1 .era-title .ln-inner'), p(0.03), d(0.13), d(0.02));

      // 20–55%: "Everyone rushed online": copies multiply, the chart climbs.
      // Arrival follows aRand with a steep lag: copies pop in one by one and
      // the chart line draws left to right. The giant stays put.
      tl.set(S, { from: 'dotcom', to: 'boom', mix: 0, lag: 0.9 }, p(0.2));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      ft(tl, S, { noise: 0 }, { noise: 0.15, ease: 'none', duration: d(0.35) }, p(0.2));

      // 55–70%: the line spikes to its peak; everything jitters, overheating.
      ft(tl, S, { spike: 0 }, { spike: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      ft(tl, S, { noise: 0.15 }, { noise: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      ft(tl, S, { camDolly: 1.25 }, { camDolly: 1.2, ease: 'none', duration: d(0.15) }, p(0.55));
      reveal(tl, q('.era-1 .era-line .ln-inner'), p(0.56), d(0.11));

      // 70–90%: the crash. The chart plunges; the letters shatter and fall.
      ft(tl, S, { crash: 0 }, { crash: 1, ease: 'power2.in', duration: d(0.16) }, p(0.7));
      ft(tl, S, { burst: 0 }, { burst: 1, ease: 'none', duration: d(0.18) }, p(0.72));
      ft(tl, S, { noise: 1 }, { noise: 0.12, ease: 'power2.out', duration: d(0.1) }, p(0.72));
      ft(tl, S, { camDolly: 1.2 }, { camDolly: 1.35, ease: 'none', duration: d(0.2) }, p(0.7));
      ft(tl, S, { chartFade: 0 }, { chartFade: 1, ease: 'none', duration: d(0.12) }, p(0.84));

      // 90–100%: one small dim ".com" dot remains. Copy steps back.
      ft(tl, q('.era-1'), { opacity: 1 }, { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
  {
    // AI: the dissolve.
    id: 'era-2',
    anchor: 'era-2',
    plate: 'PL. II · 2022 — PRESENT',
    length: 140,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      // The crashed boom is fully mixed in: switch to boom → brain. A steep
      // lag gives each particle a short window, in aRand order: the remnant
      // dot (lowest aRand) divides into the first nodes, then the brain grows.
      tl.set(S, { plate: index, from: 'boom', to: 'brain', mix: 0, lag: 0.9 }, p(0));
      exitEra(tl, q, 1, p(0), d(0.08));

      // 0–20%: the remnant dot divides into the first nodes. Title enters.
      ft(tl, S, { mix: 0 }, { mix: 0.15, ease: 'power1.inOut', duration: d(0.2) }, p(0));
      ft(tl, S, { noise: 0.12 }, { noise: 0.03, ease: 'none', duration: d(0.2) }, p(0));
      ft(tl, S, { camDolly: 1.35, camLookY: -0.3 }, { camDolly: 1.15, camLookY: -0.1, ease: 'power1.inOut', duration: d(0.25) }, p(0));
      ft(tl, S, { edgesCore: 0 }, { edgesCore: 1, ease: 'none', duration: d(0.12) }, p(0.08));
      reveal(tl, q('.era-2 .era-title .ln-inner'), p(0.05), d(0.12));

      // 20–55%: the brain forms; links fade in; pulses fire along them.
      ft(tl, S, { mix: 0.15 }, { mix: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      ft(tl, S, { edgesAll: 0 }, { edgesAll: 1, ease: 'none', duration: d(0.3) }, p(0.25));
      ft(tl, S, { meshScale: 0.85 }, { meshScale: 1, ease: 'none', duration: d(0.35) }, p(0.2));
      ft(tl, S, { frenzy: 0 }, { frenzy: 0.15, ease: 'none', duration: d(0.35) }, p(0.2));

      // 55–70%: the frenzy. Pulses race; ✦ sparkles pop up all around.
      ft(tl, S, { frenzy: 0.15 }, { frenzy: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      ft(tl, S, { sparkle: 0 }, { sparkle: 1, ease: 'none', duration: d(0.15) }, p(0.55));
      ft(tl, S, { meshScale: 1 }, { meshScale: 1.08, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      reveal(tl, q('.era-2 .era-line .ln-inner'), p(0.56), d(0.11));

      // 70–90%: no explosion. Sparkles fade first, then nodes drift away and
      // dissolve; each link snaps as the first of its nodes starts to drift.
      ft(tl, S, { dissolve: 0 }, { dissolve: 1, ease: 'none', duration: d(0.2) }, p(0.7));
      ft(tl, S, { frenzy: 1 }, { frenzy: 0, ease: 'power2.out', duration: d(0.1) }, p(0.7));
      ft(tl, S, { meshScale: 1.08 }, { meshScale: 1, ease: 'power1.inOut', duration: d(0.2) }, p(0.7));

      // 90–100%: ~6% hold, calm and connected. Copy steps back.
      ft(tl, q('.era-2'), { opacity: 1 }, { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
      ft(tl, S, { camDolly: 1.15 }, { camDolly: 1.12, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
  {
    // QUANTUM: uncertainty that settles.
    id: 'era-3',
    anchor: 'era-3',
    plate: 'PL. III · THE NEXT ERA',
    length: 140,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      // The dissolved brain is fully mixed in: switch to brain → quantum.
      // The held nodes (lowest aRand) expand first.
      tl.set(S, { plate: index, from: 'brain', to: 'quantum', mix: 0, lag: 0.55 }, p(0));
      exitEra(tl, q, 2, p(0), d(0.08));

      // 0–25%: the held nodes expand into the probability cloud. Title enters.
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'none', duration: d(0.25) }, p(0));
      ft(tl, S, { camDolly: 1.12, camLookY: -0.1 }, { camDolly: 1.05, camLookY: -0.15, ease: 'power1.inOut', duration: d(0.25) }, p(0));
      reveal(tl, q('.era-3 .era-title .ln-inner'), p(0.06), d(0.12));

      // 25–70%: superposition. Flicker, green shimmer, breathing, rings spin.
      ft(tl, S, { superpos: 0 }, { superpos: 1, ease: 'power1.in', duration: d(0.1) }, p(0.25));
      ft(tl, S, { breath: 0 }, { breath: 1, ease: 'none', duration: d(0.15) }, p(0.25));
      ft(tl, S, { ringSpeed: 0.3 }, { ringSpeed: 1, ease: 'none', duration: d(0.15) }, p(0.25));
      ft(tl, S, { camDolly: 1.05 }, { camDolly: 0.99, ease: 'none', duration: d(0.45) }, p(0.25));
      reveal(tl, q('.era-3 .era-line .ln-inner'), p(0.4), d(0.12));

      // 70–100%: the flicker settles; each particle keeps one position; the
      // cloud calms into a loose sphere.
      ft(tl, S, { superpos: 1 }, { superpos: 0, ease: 'power2.out', duration: d(0.06) }, p(0.7));
      ft(tl, S, { breath: 1 }, { breath: 0, ease: 'power1.out', duration: d(0.08) }, p(0.7));
      ft(tl, S, { ringSpeed: 1 }, { ringSpeed: 0.15, ease: 'power1.out', duration: d(0.15) }, p(0.7));
      tl.set(S, { from: 'quantum', to: 'sphere', mix: 0, lag: 0.4 }, p(0.76));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'none', duration: d(0.2) }, p(0.76));
      ft(tl, q('.era-3'), { opacity: 1 }, { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
      ft(tl, S, { camDolly: 0.99 }, { camDolly: 1.02, ease: 'none', duration: d(0.3) }, p(0.7));
    },
  },
  {
    // PURPOSE: the story resolves into the Orcapus logo.
    id: 'purpose',
    anchor: 'purpose',
    plate: 'PL. IV · EVERY ERA',
    length: 140,
    build(tl, { at, len, q, index, purposeLines }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index }, p(0));
      exitEra(tl, q, 3, p(0), d(0.08));

      // 0–20%: calm. Noise to zero, the camera stops breathing and eases in;
      // everything decelerates. "Why We Exist" enters.
      ft(tl, S, { noise: 0.03, camBreath: 1 }, { noise: 0, camBreath: 0, ease: 'power2.out', duration: d(0.2) }, p(0));
      ft(tl, S, { camDolly: 1.02, camLookY: -0.15 }, { camDolly: 0.97, camLookY: 0, ease: 'power2.inOut', duration: d(0.45) }, p(0));
      reveal(tl, q('.purpose-title .ln-inner'), p(0.05), d(0.12));

      // 20–45%: the loose sphere settles back into the Earth (full count, land
      // green, rim light). The paragraph reveals line by line.
      tl.set(S, { from: 'sphere', to: 'earthFull', mix: 0, lag: 0.45, earthScale: 1.2, lock: 0 }, p(0.2));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.25) }, p(0.2));
      ft(tl, S, { spinSpeed: 3 }, { spinSpeed: 1, ease: 'power1.out', duration: d(0.25) }, p(0.2));
      const lines = purposeLines.length;
      purposeLines.forEach((words, k) => {
        reveal(tl, words, p(0.2 + (0.2 * k) / Math.max(1, lines)), d(0.08));
      });

      // 45–75%: the Earth becomes the O. Rotation slows to a stop and it turns
      // to face the camera, upright; then the particles stream onto the outline
      // into the white ring, and the rim-lit left limb slides out into the
      // green crescent.
      ft(tl, S, { spinSpeed: 1 }, { spinSpeed: 0, ease: 'power2.out', duration: d(0.1) }, p(0.45));
      ft(tl, S, { lock: 0 }, { lock: 1, ease: 'power2.inOut', duration: d(0.1) }, p(0.45));
      ft(tl, S, { earthScale: 1.2 }, { earthScale: 0.8, ease: 'power2.inOut', duration: d(0.1) }, p(0.45));
      tl.set(S, { from: 'earthFull', to: 'oring', mix: 0, lag: 0.5 }, p(0.55));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'none', duration: d(0.2) }, p(0.55));

      // 75–90%: "rcapus" forms: particles stream in from the right.
      tl.set(S, { from: 'oring', to: 'logo', mix: 0, lag: 0.6 }, p(0.75));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.out', duration: d(0.15) }, p(0.75));

      // 90–100%: logo.png fades in exactly over the particles, which fade out
      // beneath it. Hold the finished logo.
      ft(tl, q('.purpose-logo-img'), { opacity: 0 }, { opacity: 1, ease: 'none', duration: d(0.07) }, p(0.9));
      ft(tl, S, { logoFade: 0 }, { logoFade: 1, ease: 'none', duration: d(0.08) }, p(0.91));
    },
  },
];
