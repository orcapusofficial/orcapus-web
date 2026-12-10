/**
 * Shapes are position targets for the one particle cloud.
 *
 * Every shape builder returns:
 *   position  Float32Array(count * 3)  local coordinates
 *   alt       optional Float32Array(count * 3), a second position (quantum)
 *   style     Float32Array(count * 4)  per particle:
 *               x  colour mix (0 white → 1 #09B264)
 *               y  brightness / alpha
 *               z  size multiplier
 *               w  shape-specific tag (earth: on-sphere flag; mesh: node
 *                  hash; quantum: ring 2..4)
 *   joined    how many particles the counter reports when fully formed
 *
 * The World uploads each shape once and binds the current pair as aFrom / aTo.
 * Still to come: ring (the Orcapus O) and the later chapters' shapes.
 */

export { buildDust } from './dust';
export { buildEarth, EARTH_SHARE } from './earth';
export { buildBubble, BUBBLE } from './bubble';
export { buildMesh, MESH } from './mesh';
export { buildQuantum, QUANTUM } from './quantum';
export { buildSphere } from './sphere';
