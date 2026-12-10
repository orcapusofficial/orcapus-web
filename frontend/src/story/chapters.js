/**
 * The story, as a list of chapters. Each chapter has a plate (internal name), a
 * scroll length in track units (1 = 1lvh) and a build(tl, ctx) that adds its
 * tweens to the one scrubbed master timeline, covering [at, at + len].
 * Pinned chapters have a fixed length; flow chapters (Engineering, Contact:
 * ordinary sections that scroll over the world) take their length from their
 * section's measured height (`flow` = its selector), plus one viewport when a
 * pinned chapter follows (the section scrolls fully off before that chapter's
 * copy appears; see Story.jsx).
 *
 * Order: Opening → I Dot-com → II AI → III Quantum → IV Why We Exist (Earth
 * into the logo, which docks into the header) → Our Products → What We
 * Engineer → Principles → Contact → footer.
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
import { impactProducts } from '../data/products';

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

/** Lines leave upward through their clip masks. */
const unreveal = (tl, targets, at, duration) =>
  ft(tl, targets, { '--ly': 0, opacity: 1 }, { '--ly': -110, opacity: 0, ease: 'power2.in', duration }, at);

/** Fade copy in (or out) with a small rise. */
const fadeIn = (tl, targets, at, duration) =>
  ft(tl, targets, { opacity: 0, '--ty': 14 }, { opacity: 1, '--ty': 0, ease: 'power2.out', duration }, at);
const fadeOut = (tl, targets, at, duration) =>
  ft(tl, targets, { opacity: 1, '--ty': 0 }, { opacity: 0, '--ty': -20, ease: 'power1.in', duration }, at);

const CHAPTER = 160;
// Our Products: the first product's impact, and each further one.
const IMPACT_FIRST = 200;
const IMPACT_NEXT = 120;
const IMPACT_TAIL = 26; // the globe dissolving, overlapping the last pull-back
// The last impact's stage time x (% of its chapter, 12–100) from the chapter start.
const lastStage = (x) => {
  const n = impactProducts.length;
  const a = n === 1 ? 0 : IMPACT_FIRST + IMPACT_NEXT * (n - 2);
  const i0 = n === 1 ? a + 24 : a + 12;
  const b = a + (n === 1 ? IMPACT_FIRST : IMPACT_NEXT);
  return i0 + ((b - i0) * (x - 12)) / 88;
};
const PRODUCTS_LEN = lastStage(90) + IMPACT_TAIL;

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
    build(tl, { at, len, q, index, purposeLines, flight, anchorBox, headerImg, headerBox }) {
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

      // 75–84%: "rcapus" forms: particles stream in from the right.
      tl.set(S, { from: 'oring', to: 'logo', mix: 0, lag: 0.6 }, p(0.75));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.out', duration: d(0.09) }, p(0.75));

      // 82–88%: logo.png fades in exactly over the particles, which fade out
      // beneath it.
      ft(tl, q('.purpose-logo-img'), { opacity: 0 }, { opacity: 1, ease: 'none', duration: d(0.05) }, p(0.82));
      ft(tl, S, { logoFade: 0 }, { logoFade: 1, ease: 'none', duration: d(0.05) }, p(0.83));

      // 89–100%: the crisp logo shrinks into the header's logo position (and
      // is the header logo from then on); the copy steps out. Scrolling back
      // undocks it exactly. (Explicit from-values, not tl.set: a set records
      // whatever value it finds on first render, which after a restore jump
      // can be the wrong one.)
      const dock = p(0.89);
      ft(tl, q('.purpose-logo-img'), { opacity: 1 }, { opacity: 0, ease: 'none', duration: 0.01 }, dock);
      ft(tl, flight, { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.01 }, dock);
      if (headerImg && headerBox && anchorBox.height) {
        const hb = headerBox;
        const scale = (hb.height * 1.03) / anchorBox.height; // crop box ≈ the crescent's diameter
        const left = hb.left - 0.005 * anchorBox.width * scale; // crescent's left edge on the mark's
        const top = hb.top + hb.height / 2 - 0.479 * anchorBox.height * scale; // O centre on the mark's centre
        ft(tl, flight, { x: 0, y: 0, scale: 1 }, { x: left - anchorBox.left, y: top - anchorBox.top, scale, ease: 'power2.inOut', duration: d(0.1) }, dock + 0.01);
        ft(tl, headerImg, { opacity: 1 }, { opacity: 0, ease: 'none', duration: d(0.02) }, p(0.97));
      }
      // The (faded) particle logo follows it, for Our Products to start from.
      ft(tl, S, { logoDock: 0 }, { logoDock: 1, ease: 'none', duration: d(0.1) }, dock + 0.01);
      fadeOut(tl, q('.purpose-copy'), dock, d(0.07));
    },
  },
  {
    // PRODUCTS · Impact: each product arrives as an asteroid in its own
    // colour, strikes the Earth, the camera dives into the crater and the
    // product is revealed there. One impact per product, in list order.
    id: 'products',
    anchor: 'products',
    plate: 'PL. V · OUR PRODUCTS',
    length: PRODUCTS_LEN,
    exit: 34, // What We Engineer scrolls in as the dissolve begins (its heading reveals 8% above the bottom)
    build(tl, { at, q, index }) {
      tl.set(S, { plate: index }, at);

      // 0–12%: the docked logo's particles re-form the full Earth, centred
      // and turning. "Our Products" enters and stays through the reveals.
      // The particles stream out of the docked header logo (behind the header
      // bar) and fill out into the Earth.
      tl.set(S, { from: 'logo', to: 'globe', mix: 0, lag: 0.35 }, at);
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: 24 }, at);
      ft(tl, S, { logoFade: 1 }, { logoFade: 0, ease: 'none', duration: 2 }, at);
      ft(tl, S, { lock: 1, spinSpeed: 0, camDolly: 0.97 }, { lock: 0, spinSpeed: 1, camDolly: 1, ease: 'power1.inOut', duration: 14 }, at);
      reveal(tl, q('.products-title .ln-inner'), at + 3, 12);

      impactProducts.forEach((_, k) => {
        const I = S.impacts[k];
        // The first impact takes 200 units (its first 12% = the Earth
        // forming); each later one 120, its first 12 units turning the Earth.
        const a = k === 0 ? at : at + IMPACT_FIRST + IMPACT_NEXT * (k - 1);
        const b = a + (k === 0 ? IMPACT_FIRST : IMPACT_NEXT);
        const faceFrom = k === 0 ? a + 4 : a;
        const i0 = k === 0 ? a + 24 : a + 12;
        // Stage times in % of the first impact's chapter (12–100%).
        const g = (x) => i0 + ((b - i0) * (x - 12)) / 88;
        const dd = (x) => ((b - i0) * x) / 88;

        // The Earth turns the impact site to face the camera.
        ft(tl, I, { face: 0 }, { face: 1, ease: 'power2.inOut', duration: i0 - faceFrom }, faceFrom);
        // 12–30%: the asteroid streaks in from deep space, top right.
        ft(tl, I, { fly: 0 }, { fly: 1, ease: 'power1.in', duration: dd(18) }, g(12));
        // 30–38%: impact. Bloom, shockwave, crater, sparks; the crater glows.
        ft(tl, I, { bloom: 0 }, { bloom: 1, ease: 'power2.out', duration: dd(1.2) }, g(30));
        ft(tl, I, { bloom: 1 }, { bloom: 0, ease: 'power1.in', duration: dd(4) }, g(31.2));
        ft(tl, I, { shock: 0 }, { shock: 1, ease: 'power1.out', duration: dd(8) }, g(30));
        ft(tl, I, { crater: 0 }, { crater: 1, ease: 'power2.out', duration: dd(6) }, g(30.5));
        ft(tl, I, { spark: 0 }, { spark: 1, ease: 'none', duration: dd(7.5) }, g(30));
        ft(tl, I, { glow: 0 }, { glow: 1, ease: 'power1.out', duration: dd(5) }, g(31));
        // 38–60%: the dive into the crater.
        ft(tl, I, { dive: 0 }, { dive: 1, ease: 'power2.inOut', duration: dd(22) }, g(38));
        // 60–85%: the reveal: the product's badge in the crater (a live link).
        ft(tl, I, { reveal: 0 }, { reveal: 1, ease: 'power2.out', duration: dd(6) }, g(60));
        ft(tl, I, { reveal: 1 }, { reveal: 0, ease: 'power1.in', duration: dd(3.5) }, g(82.5));
        // 85–100%: pull back; the crater stays as a small glowing marker.
        ft(tl, I, { dive: 1 }, { dive: 0, ease: 'power2.inOut', duration: dd(13) }, g(85));
        ft(tl, I, { glow: 1 }, { glow: 0.55, ease: 'none', duration: dd(10) }, g(86));
        ft(tl, I, { face: 1 }, { face: 0, ease: 'power1.inOut', duration: dd(12) }, g(88));
        // The heading leaves with the last product's pull-back.
        if (k === impactProducts.length - 1) unreveal(tl, q('.products-title .ln-inner'), g(85), dd(8));
      });

      // The last IMPACT_TAIL units: the globe (craters and all) dissolves
      // into a faint, dim particle field. After this chapter there is no globe.
      const end = at + lastStage(90);
      tl.set(S, { from: 'globe', to: 'dust', mix: 0, lag: 0.6 }, end);
      ft(tl, S, { mix: 0, dim: 1 }, { mix: 1, dim: 0.45, ease: 'power1.inOut', duration: IMPACT_TAIL }, end);
    },
  },
  {
    // WHAT WE ENGINEER: a content section over faint horizontal data streams.
    id: 'engineering',
    flow: '#engineering',
    plate: 'PL. VI · ENGINEERING',
    build(tl, { at, len, index }) {
      const p = (f) => at + len * f;
      const d = (f) => len * f;
      tl.set(S, { plate: index, from: 'dust', to: 'streams', mix: 0, lag: 0.4 }, p(0));
      ft(tl, S, { mix: 0, dim: 0.45 }, { mix: 1, dim: 0.6, ease: 'power1.inOut', duration: d(0.3) }, p(0));
    },
  },
  {
    // PRINCIPLES: the words lead; the world is dim and ordered. Starts while
    // What We Engineer's last ~30% is still scrolling out (its copy sits at
    // the bottom of the screen, clear of it); no hold at the end.
    id: 'principles',
    anchor: 'philosophy',
    plate: 'PL. VII · PRINCIPLES',
    length: 142,
    enter: 39,
    exit: 20, // Contact's heading reveals (8% above the bottom) as the copy is ~70% faded
    build(tl, { at, q, index }) {
      const u = (x) => at + x;
      tl.set(S, { plate: index }, at);

      // 0–20: the faint data streams gather into a noise field. Intro enters.
      tl.set(S, { from: 'streams', to: 'dust', mix: 0, lag: 0.5 }, at);
      ft(tl, S, { mix: 0, dim: 0.6 }, { mix: 1, dim: 0.5, ease: 'power1.inOut', duration: 20 }, at);
      reveal(tl, q('.principles-intro .ln-inner'), u(4), 12);
      ft(tl, S, { camDolly: 1 }, { camDolly: 1.02, ease: 'none', duration: 142 }, at);

      // 20–60: Clarity. The field snaps from noise into a precise grid.
      tl.set(S, { from: 'dust', to: 'grid', mix: 0, lag: 0.25 }, u(20));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power3.inOut', duration: 16 }, u(20));
      reveal(tl, q('.principle-1 .ln-inner'), u(21), 11);
      fadeIn(tl, q('.principle-1 .principle-text'), u(27), 8);
      fadeOut(tl, q('.principle-1'), u(54), 6);

      // 60–100: Longevity. Slow concentric rings expanding outward.
      tl.set(S, { from: 'grid', to: 'rings', mix: 0, lag: 0.5 }, u(60));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: 18 }, u(60));
      reveal(tl, q('.principle-2 .ln-inner'), u(61), 11);
      fadeIn(tl, q('.principle-2 .principle-text'), u(67), 8);
      fadeOut(tl, q('.principle-2'), u(94), 6);

      // 100–142: Purpose. Everything streams toward one bright green point;
      // the copy steps out as Contact scrolls in.
      tl.set(S, { from: 'rings', to: 'converge', mix: 0, lag: 0.5 }, u(100));
      ft(tl, S, { mix: 0 }, { mix: 1, ease: 'power1.inOut', duration: 18 }, u(100));
      reveal(tl, q('.principle-3 .ln-inner'), u(101), 11);
      fadeIn(tl, q('.principle-3 .principle-text'), u(107), 8);
      fadeOut(tl, q('.principles'), u(132), 10);
    },
  },
  {
    // CONTACT: no Earth. Principles' green point softly fades out into a
    // very faint dust field, so the form stands on a plain stage; the page
    // ends with the footer line.
    id: 'contact',
    flow: '.contact-chapter',
    plate: 'PL. VIII · CONTACT',
    build(tl, { at, len, index }) {
      tl.set(S, { plate: index, from: 'converge', to: 'dust', mix: 0, lag: 0.6 }, at);
      ft(tl, S, { mix: 0, dim: 0.5 }, { mix: 1, dim: 0.25, ease: 'power1.inOut', duration: len * 0.45 }, at);
    },
  },
];

/**
 * The scroll document, in order: runs of consecutive pinned chapters (each a
 * spacer of their total length + one viewport, holding their anchors) and the
 * flow chapters between them. Within a pinned run, scroll position = timeline
 * time, so each anchor sits at its chapter's start.
 */
export const segments = chapters.reduce((list, c) => {
  const last = list[list.length - 1];
  if (c.flow) list.push({ flow: c });
  else if (last && last.pinned) last.pinned.push(c);
  else list.push({ pinned: [c] });
  return list;
}, []);

/*
 * Overlaps: a pinned chapter's `exit` = units of its end during which the
 * next flow section already scrolls in; `enter` = units of its start while
 * the previous flow section is still scrolling out. A pinned run's spacer is
 * its chapters + one viewport, less those overlaps; a flow chapter's length
 * is its section's height (+ one viewport, less the next `enter`, when a
 * pinned chapter follows), less the previous `exit`. Scroll = timeline time.
 */
segments.forEach((seg, i) => {
  if (!seg.pinned) return;
  const first = seg.pinned[0];
  const last = seg.pinned[seg.pinned.length - 1];
  seg.units =
    seg.pinned.reduce((sum, c) => sum + c.length, 0) +
    100 -
    (segments[i - 1]?.flow ? first.enter || 0 : 0) -
    (segments[i + 1]?.flow ? last.exit || 0 : 0);
});

/** Timeline length of a flow chapter whose section is `units` tall. */
export const flowLength = (chapter, units) => {
  const i = chapters.indexOf(chapter);
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  return units + (next && !next.flow ? 100 - (next.enter || 0) : 0) - (prev && !prev.flow ? prev.exit || 0 : 0);
};
