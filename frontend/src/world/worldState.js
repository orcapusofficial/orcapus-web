/**
 * The particle world's state. Timelines (the opening intro and the scrubbed
 * master timeline) write these values; the World's render loop reads them
 * every frame. Plain numbers and strings, so GSAP can tween and set them and
 * scrubbing backwards reverts them exactly.
 *
 * Effects belong to shapes (burst → bubble, dissolve/frenzy → mesh,
 * superpos/breath → quantum), so they stay in force while that shape is
 * either side of the current pair.
 */

export const worldState = {
  // Which shapes are bound as aFrom / aTo, and the mix between them.
  from: 'dust',
  to: 'earth',
  gather: 0, // opening intro: dust → earth (time-based)
  mix: 0,    // scroll-driven mix for every later pair

  lag: 0.38, // per-particle stagger of the mix (not 'stagger': GSAP reserves that key)
  noise: 0,
  spinSpeed: 1,

  // Chapter I · bubble
  bubbleRise: 0.15,
  bubbleSwell: 1,
  burst: 0,
  gravity: 2.4,

  // Chapter II · mesh
  meshScale: 0.85,
  frenzy: 0,
  dissolve: 0,
  edgesCore: 0, // held-network edges
  edgesAll: 0,  // every edge

  // Chapter III · quantum
  superpos: 0,
  breath: 0,
  ringSpeed: 0.3,

  // Camera: distance multiplier on the layout's base distance, and look height.
  camDolly: 1,
  camLookY: 0,

  // HUD
  plate: 0,
};
