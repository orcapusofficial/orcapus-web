/**
 * Shapes are position targets for the one particle cloud.
 *
 * Every shape builder takes (count, rand) and returns:
 *   position  Float32Array(count * 3)  local coordinates
 *   style     Float32Array(count * 4)  per particle:
 *               x  colour mix (0 white → 1 #09B264)
 *               y  brightness / alpha
 *               z  size multiplier
 *               w  1 if the particle belongs to the Earth sphere (spins, rim light, back-face dimming)
 *   joined    how many particles the counter should report when this shape is fully formed
 *
 * The World uploads each shape once and swaps which ones are bound as
 * aFrom / aTo at chapter boundaries. Later chapters add: mesh (AI), quantum,
 * ring (the Orcapus O).
 */

export { buildDust } from './dust';
export { buildEarth, EARTH_SHARE } from './earth';
export { buildBubble, BUBBLE } from './bubble';
