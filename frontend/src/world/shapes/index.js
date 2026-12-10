/**
 * Shapes are position targets for the one particle cloud.
 *
 * Every shape builder returns:
 *   position  Float32Array(count * 3)  local coordinates
 *   alt       optional Float32Array(count * 3), a second position
 *   style     Float32Array(count * 4)  per particle:
 *               x  colour mix (0 white → 1 #09B264)
 *               y  brightness / alpha
 *               z  size multiplier
 *               w  shape-specific tag (see each shape)
 *   joined    how many particles the counter reports when fully formed
 *
 * The World uploads each shape once and binds the current pair as aFrom / aTo.
 */

export { buildDust } from './dust';
export { buildEarth, EARTH_SHARE } from './earth';
export { buildDotcom, DOTCOM, CHART } from './dotcom';
export { buildBrain, BRAIN } from './brain';
export { buildGraph } from './graph';
export { buildQuantum, QUANTUM } from './quantum';
export { buildSphere } from './sphere';
export { buildLogo } from './logo';
export { buildGrid, buildRings, buildConverge, GRID } from './principles';
export { buildOrbit, ORBIT } from './orbit';
export { buildStreams } from './streams';
export { sampleText } from './text';
