/**
 * The particle world's state. Timelines (the opening intro and the scrubbed
 * master timeline) write these values; the World's render loop reads them
 * every frame. Plain numbers and strings, so GSAP can tween and set them and
 * scrubbing backwards reverts them exactly.
 */

export const worldState = {
  // Which shapes are bound as aFrom / aTo, and the mix between them.
  from: 'dust',
  to: 'earth',
  gather: 0, // opening intro: dust → earth (time-based)
  mix: 0,    // scroll-driven mix for every later pair

  stagger: 0.38,
  noise: 0,
  spinSpeed: 1,

  // Bubble transform.
  bubbleRise: 0.15,
  bubbleSwell: 1,

  burst: 0,
  remnant: 0.035,
  gravity: 2.4,

  // Camera: distance multiplier on the layout's base distance, and look height.
  camDolly: 1,
  camLookY: 0,
  camShiftX: 0, // 0 = Earth layout, 1 = centred on the bubble

  // HUD
  plate: 0,
};
