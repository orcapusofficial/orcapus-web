/**
 * The particle world's state. Timelines (the opening intro and the scrubbed
 * master timeline) write these values; the World's render loop reads them
 * every frame. Plain numbers and strings, so GSAP can tween and set them and
 * scrubbing backwards reverts them exactly.
 *
 * Effects belong to shapes (burst/spike/crash → boom, frenzy → brain,
 * grow/dissolve/frenzy → graph, superpos/breath → quantum, logoFade → logo),
 * so they stay in force while that shape is either side of the current pair.
 */

import { impactProducts } from '../data/products';

export const worldState = {
  // Which shapes are bound as aFrom / aTo, and the mix between them.
  from: 'dust',
  to: 'earth',
  gather: 0, // opening intro: dust → earth (time-based)
  mix: 0,    // scroll-driven mix for every later pair
  lag: 0.38, // per-particle stagger of the mix (not 'stagger': GSAP reserves that key)

  noise: 0,
  spinSpeed: 1,
  lock: 0, // Earth: 0 = spinning and tilted, 1 = facing the camera, upright, still

  // Chapter I · dot-com
  spike: 0,
  crash: 0,
  chartFade: 0,
  burst: 0,
  gravity: 2.4,

  // Chapter II · AI brain, then the knowledge graph
  meshScale: 0.85,
  frenzy: 0,
  grow: 0,     // graph: clusters sprout outward as this runs 0 → 1
  dissolve: 0, // graph: nodes drift away, links snap; the root holds
  edgesCore: 0, // held-network edges
  edgesAll: 0,  // every edge

  // Chapter III · quantum
  superpos: 0,
  breath: 0,
  ringSpeed: 0.3,

  // Chapter IV · purpose
  earthScale: 1.2, // Earth radius in crescent radii
  logoFade: 0,     // particle logo fades as logo.png fades in
  logoDock: 0,     // the particle logo follows the crisp logo into the header (end of IV)

  // Camera: distance multiplier on the layout's base distance, look height,
  // focus (0 = centre, 1 = looking straight at the brain / graph), and how
  // much it breathes (0 from Chapter IV on, so screen-anchored things line up).
  camDolly: 1,
  camLookY: 0,
  camFocus: 0,
  camBreath: 1,

  // Whole-world brightness (dimmer in Principles, so the words lead).
  dim: 1,

  // Our Products · Impact: one entry per product (data/products.js), in order,
  // each 0 → 1: face (the Earth turns the impact site to the camera), fly
  // (the asteroid), shock (shockwave across the surface), crater (forms),
  // spark (sparks arc out and fall back), bloom (brief flash at contact),
  // glow (crater glow; ~0.55 afterwards = the marker), dive (the camera into
  // the crater), reveal (the product badge). See ProductImpact.jsx.
  impacts: impactProducts.map(() => ({
    face: 0, fly: 0, shock: 0, crater: 0, spark: 0, bloom: 0, glow: 0, dive: 0, reveal: 0,
  })),

  // Current chapter index (internal; nothing on screen shows it).
  plate: 0,
};
