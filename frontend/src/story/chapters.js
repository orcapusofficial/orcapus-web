/**
 * The story, as a list of chapters. Each chapter has a plate (internal name), a
 * scroll length in track units (1 = 1lvh) and a build(tl, ctx) that adds its
 * tweens to the one scrubbed master timeline, covering [at, at + len].
 * Pinned chapters have a fixed length; flow chapters (VII, VIII: ordinary
 * sections that scroll over the world) take their length from their section's
 * measured height (`flow` = its selector).
 *
 * Every tween after the opening uses fromTo with immediateRender: false (via
 * `ft`), so building the timeline never disturbs earlier state and scrubbing
 * or jumping in either direction lands on exact values. Shape pairs switch
 * with tl.set at a moment where the old pair is fully mixed (mix = 1) and the
 * new one starts at mix = 0, which look identical.
 *
 * Adding a chapter = adding an entry here (plus its DOM in Story.jsx and any
 * new shape in src/world/shapes/).
 */

import { worldState } from '../world/worldState';

const S = worldState;

const ft = (tl, target, from, to, at) => tl.fromTo(target, from, { ...to, immediateRender: false }, at);

/*
 * Text only ever moves vertically, and never through `transform`: tweens
 * drive CSS variables read by the individual `translate` property (Story.css),
 * so every text element keeps transform: none and sits perfectly level at
 * every scroll position. --ly = % of the line's height, --ty = px.
 */

/** Line-by-line reveal out of the clip mask: translateY plus opacity only. */
const reveal = (tl, targets, at, duration, stagger = 0) =>
  ft(tl, targets, { '--ly': 110, opacity: 0 }, { '--ly': 0, opacity: 1, ease: 'power3.out', duration, stagger }, at);

/** The previous era's copy steps out as the next era begins. */
const exitEra = (tl, q, n, at, duration) =>
  ft(tl, q(`.era-${n}`), { opacity: 0.35, '--ty': 0 }, { opacity: 0, '--ty': -24, ease: 'none', duration }, at);

/** Fade copy in (or out) with a small rise. */
const fadeIn = (tl, targets, at, duration) =>
  ft(tl, targets, { opacity: 0, '--ty': 14 }, { opacity: 1, '--ty': 0, ease: 'power2.out', duration }, at);
const fadeOut = (tl, targets, at, duration) =>
  ft(tl, targets, { opacity: 1, '--ty': 0 }, { opacity: 0, '--ty': -20, ease: 'power1.in', duration }, at);

const CHAPTER = 160;

export const chapters = [
  {
    id: 'opening',
    anchor: 'top',
    plate: 'PL. 00 · THE PRESENT',
    length: 100,
    build(tl, { at, len, q }) {
      const p = (f) => at + len * f;
      // The hero copy drifts up and fades; the camera starts to ease back.
      tl.fromTo(q('.opening-copy'), { opacity: 1, '--ty': 0 }, { opacity: 0, '--ty': -48, ease: 'none', duration: len * 0.6 }, p(0.1));
      ft(tl, S, { camDolly: 1 }, { camDolly: 1.04, ease: 'none', duration: len }, p(0));
    },
  },
  {
    // DOT-COM: the explosion.
    id: 'era-1',
    anchor: 'era-1',
    plate: 'PL. I · 1995 — 2001',
    length: CHAPTER,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index, from: 'earth', to: 'dotcom', mix: 0, lag: 0.45 }, p(0));

      // 0–20%: particles leave the Earth and form a giant glowing ".com".
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.2) }, p(0));
      ft(tl, S, { camDolly: 1.04, camLookY: 0, spinSpeed: 1 }, { camDolly: 1.25, camLookY: -0.3, spinSpeed: 3, ease: 'none', duration: d(0.2) }, p(0));
      reveal(tl, q('.era-1 .era-title .ln-inner'), p(0.03), d(0.13), d(0.02));

      // 20–55%: "Everyone rushed online": copies multiply, the chart climbs.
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
    // AI: the brain, the knowledge graph, the dissolve.
    id: 'era-2',
    anchor: 'era-2',
    plate: 'PL. II · 2022 — PRESENT',
    length: CHAPTER,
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
      ft(tl, S, { meshScale: 0.85 }, { meshScale: 1, ease: 'none', duration: d(0.32) }, p(0.2));
      ft(tl, S, { frenzy: 0 }, { frenzy: 0.15, ease: 'none', duration: d(0.35) }, p(0.2));

      // 55–70%: the camera zooms into the brain; its nodes open out into a
      // knowledge graph that sprouts cluster after cluster, faster and faster,
      // links multiplying, pulses racing.
      ft(tl, S, { camFocus: 0, camDolly: 1.15 }, { camFocus: 1, camDolly: 0.72, ease: 'power2.inOut', duration: d(0.11) }, p(0.52));
      ft(tl, S, { meshScale: 1 }, { meshScale: 1.12, ease: 'power1.in', duration: d(0.03) }, p(0.52));
      tl.set(S, { from: 'brain', to: 'graph', mix: 0, lag: 0.3 }, p(0.55));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.08) }, p(0.55));
      ft(tl, S, { grow: 0 }, { grow: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      ft(tl, S, { frenzy: 0.15 }, { frenzy: 1, ease: 'power2.in', duration: d(0.15) }, p(0.55));
      reveal(tl, q('.era-2 .era-line .ln-inner'), p(0.56), d(0.11));

      // 70–90%: no explosion. Nodes drift away and dissolve; each link snaps
      // as the first of its nodes starts to drift. The camera pulls back.
      ft(tl, S, { dissolve: 0 }, { dissolve: 1, ease: 'none', duration: d(0.2) }, p(0.7));
      ft(tl, S, { frenzy: 1 }, { frenzy: 0, ease: 'power2.out', duration: d(0.1) }, p(0.7));
      ft(tl, S, { camFocus: 1, camDolly: 0.72 }, { camFocus: 0, camDolly: 1.12, ease: 'power1.inOut', duration: d(0.3) }, p(0.7));

      // 90–100%: the root network holds, calm and connected. Copy steps back.
      ft(tl, q('.era-2'), { opacity: 1 }, { opacity: 0.35, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
  {
    // QUANTUM: uncertainty that settles.
    id: 'era-3',
    anchor: 'era-3',
    plate: 'PL. III · THE NEXT ERA',
    length: CHAPTER,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      // The dissolved graph is fully mixed in: switch to graph → quantum.
      // The held root network (lowest aRand) expands first.
      tl.set(S, { plate: index, from: 'graph', to: 'quantum', mix: 0, lag: 0.55 }, p(0));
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
    anchor: 'about',
    plate: 'PL. IV · EVERY ERA',
    length: CHAPTER,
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

      // 45–75%: the Earth becomes the O.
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
  {
    // PRINCIPLES: the words lead; the world is dim and ordered.
    id: 'principles',
    anchor: 'philosophy',
    plate: 'PL. V · PRINCIPLES',
    length: CHAPTER,
    build(tl, { at, len, q, index, flight, anchorBox, headerImg, headerBox }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index }, p(0));

      // 0–15%: the crisp logo shrinks into the header's logo position (and is
      // the header logo from then on); its particles release into a faint
      // field. The Chapter IV copy steps out; the intro line enters.
      // (Explicit from-values, not tl.set: a set records whatever value it finds
      // on first render, which after a restore jump can be the wrong one.)
      ft(tl, q('.purpose-logo-img'), { opacity: 1 }, { opacity: 0, ease: 'none', duration: 0.01 }, p(0));
      ft(tl, flight, { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.01 }, p(0));
      if (headerImg && headerBox && anchorBox.height) {
        const hb = headerBox;
        const scale = (hb.height * 1.03) / anchorBox.height; // crop box ≈ the crescent's diameter
        const left = hb.left - 0.005 * anchorBox.width * scale; // crescent's left edge on the mark's
        const top = hb.top + hb.height / 2 - 0.479 * anchorBox.height * scale; // O centre on the mark's centre
        ft(tl, flight, { x: 0, y: 0, scale: 1 }, { x: left - anchorBox.left, y: top - anchorBox.top, scale, ease: 'power2.inOut', duration: d(0.13) }, p(0.01));
        ft(tl, headerImg, { opacity: 1 }, { opacity: 0, ease: 'none', duration: d(0.03) }, p(0.11));
      }
      fadeOut(tl, q('.purpose-copy'), p(0), d(0.07));
      tl.set(S, { from: 'logo', to: 'dust', mix: 0, lag: 0.6 }, p(0));
      ft(tl, S, { mix: 0, dim: 1 }, { mix: 1, dim: 0.5, ease: 'power1.inOut', duration: d(0.15) }, p(0));
      reveal(tl, q('.principles-intro .ln-inner'), p(0.06), d(0.08));
      ft(tl, S, { camDolly: 0.97 }, { camDolly: 1.02, ease: 'none', duration: d(1) }, p(0));

      // 15–40%: Clarity. The field snaps from noise into a precise grid.
      tl.set(S, { from: 'dust', to: 'grid', mix: 0, lag: 0.25 }, p(0.15));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power3.inOut', duration: d(0.1) }, p(0.15));
      reveal(tl, q('.principle-1 .ln-inner'), p(0.16), d(0.07));
      fadeIn(tl, q('.principle-1 .principle-text'), p(0.2), d(0.05));
      fadeOut(tl, q('.principle-1'), p(0.36), d(0.04));

      // 40–65%: Longevity. Slow concentric rings expanding outward.
      tl.set(S, { from: 'grid', to: 'rings', mix: 0, lag: 0.5 }, p(0.4));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.12) }, p(0.4));
      reveal(tl, q('.principle-2 .ln-inner'), p(0.41), d(0.07));
      fadeIn(tl, q('.principle-2 .principle-text'), p(0.45), d(0.05));
      fadeOut(tl, q('.principle-2'), p(0.61), d(0.04));

      // 65–90%: Purpose. Everything streams toward one bright green point.
      tl.set(S, { from: 'rings', to: 'converge', mix: 0, lag: 0.5 }, p(0.65));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.12) }, p(0.65));
      reveal(tl, q('.principle-3 .ln-inner'), p(0.66), d(0.07));
      fadeIn(tl, q('.principle-3 .principle-text'), p(0.7), d(0.05));
      // 90–100%: hold.
    },
  },
  {
    // PRODUCTS: the Orcapus O with each product on its own orbit.
    id: 'products',
    anchor: 'products',
    plate: 'PL. VI · PRODUCTS',
    length: CHAPTER,
    build(tl, { at, len, q, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index }, p(0));
      fadeOut(tl, q('.principles'), p(0), d(0.06));

      // The particle world dims to a faint starfield; the product system is a
      // crisp DOM/SVG layer above it (ProductOrbit.jsx), driven by prod*.
      tl.set(S, { from: 'converge', to: 'dust', mix: 0, lag: 0.5 }, p(0));
      ft(tl, S, { mix: 0, dim: 0.5 }, { mix: 1, dim: 0.32, ease: 'power1.inOut', duration: d(0.16) }, p(0));
      ft(tl, S, { camDolly: 1.02 }, { camDolly: 0.95, ease: 'none', duration: d(1) }, p(0));
      fadeIn(tl, q('.products-label'), p(0.05), d(0.06));

      // Entry: the rings draw on, then the O fades in, then the icon arrives
      // along its ring, then the filament connects.
      ft(tl, S, { prodRings: 0 }, { prodRings: 1, ease: 'none', duration: d(0.14) }, p(0.02));
      ft(tl, S, { prodO: 0 }, { prodO: 1, ease: 'power1.out', duration: d(0.07) }, p(0.12));
      ft(tl, S, { prodArrive: 0 }, { prodArrive: 1, ease: 'power2.out', duration: d(0.1) }, p(0.18));
      ft(tl, S, { prodConnect: 0 }, { prodConnect: 1, ease: 'power1.inOut', duration: d(0.07) }, p(0.27));

      // 34–82%: the system holds; the icons orbit on the clock and are live links.

      // Exit, the same steps in reverse order.
      ft(tl, S, { prodConnect: 1 }, { prodConnect: 0, ease: 'power1.inOut', duration: d(0.04) }, p(0.82));
      ft(tl, S, { prodArrive: 1 }, { prodArrive: 0, ease: 'power2.in', duration: d(0.06) }, p(0.85));
      ft(tl, S, { prodO: 1 }, { prodO: 0, ease: 'power1.in', duration: d(0.05) }, p(0.9));
      ft(tl, S, { prodRings: 1 }, { prodRings: 0, ease: 'none', duration: d(0.07) }, p(0.92));
      fadeOut(tl, q('.products-label'), p(0.88), d(0.08));
      ft(tl, S, { dim: 0.32 }, { dim: 0.55, ease: 'none', duration: d(0.1) }, p(0.9));
    },
  },
  {
    // ENGINEERING: a content section scrolling over slow data streams.
    id: 'engineering',
    flow: '#engineering',
    plate: 'PL. VII · ENGINEERING',
    build(tl, { at, len, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index, from: 'dust', to: 'streams', mix: 0, lag: 0.4 }, p(0));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: d(0.3) }, p(0));
      ft(tl, S, { camDolly: 0.95 }, { camDolly: 1, ease: 'none', duration: d(1) }, p(0));
    },
  },
  {
    // CONTACT: the field gathers back into a small, calm Earth. The story
    // ends where it began.
    id: 'contact',
    flow: '.contact-chapter',
    plate: 'PL. VIII · CONTACT',
    build(tl, { at, len, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index, from: 'streams', to: 'earthEnd', mix: 0, lag: 0.45 }, p(0));
      ft(tl, S, { mix: 0, dim: 0.55 }, { mix: 1, dim: 0.8, ease: 'power1.inOut', duration: d(0.45) }, p(0));
      ft(tl, S, { lock: 1, spinSpeed: 0 }, { lock: 0, spinSpeed: 0.6, ease: 'power1.inOut', duration: d(0.4) }, p(0));
    },
  },
];

/** Scroll length of the pinned chapters (the track), in track units. */
export const FIXED_TOTAL = chapters.filter((c) => !c.flow).reduce((sum, c) => sum + c.length, 0);
