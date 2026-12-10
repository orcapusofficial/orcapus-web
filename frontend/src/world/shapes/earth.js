/**
 * The Earth: points on a Fibonacci sphere, classified land / ocean with the
 * build-time land mask. Land is dense and bright (~30% green); ocean is sparse
 * and dim white. EARTH_SHARE of the particles form the sphere; the rest stay
 * as faint ambient dust (they join later, which is what the counter shows).
 */
import { isLand } from '../landMask';

export const EARTH_SHARE = 0.7;
const OCEAN_KEEP = 0.2; // fraction of ocean candidates kept

export function buildEarth(count, rand, dust, share = EARTH_SHARE) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const onSphere = Math.floor(count * share);

  // Land is ~29% of the sphere. Size the candidate set so that all land plus
  // OCEAN_KEEP of the ocean is roughly onSphere points.
  const candidates = Math.ceil(onSphere / (0.29 + OCEAN_KEEP * 0.71));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const land = [];
  const ocean = [];
  for (let k = 0; k < candidates; k++) {
    const y = 1 - (2 * (k + 0.5)) / candidates;
    const r = Math.sqrt(1 - y * y);
    const phi = k * golden;
    const x = Math.cos(phi) * r;
    const z = Math.sin(phi) * r;
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = (Math.atan2(x, z) * 180) / Math.PI; // lon 0 faces the viewer (+z)
    (isLand(lon, lat) ? land : ocean).push(x, y, z);
  }

  let i = 0;
  const put = (x, y, z, cm, br, sz, w) => {
    position[i * 3] = x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = z;
    style[i * 4] = cm;
    style[i * 4 + 1] = br;
    style[i * 4 + 2] = sz;
    style[i * 4 + 3] = w;
    i++;
  };

  const landCount = Math.min(land.length / 3, onSphere);
  for (let k = 0; k < landCount; k++) {
    put(land[k * 3], land[k * 3 + 1], land[k * 3 + 2], rand() < 0.3 ? 1 : 0, 0.62 + rand() * 0.3, 1, 1);
  }
  // Evenly thinned ocean to fill the rest of the sphere.
  const need = onSphere - landCount;
  const oceanN = ocean.length / 3;
  for (let k = 0; k < need && oceanN > 0; k++) {
    const j = Math.floor((k * oceanN) / need);
    put(ocean[j * 3], ocean[j * 3 + 1], ocean[j * 3 + 2], 0, 0.15 + rand() * 0.1, 0.8, 1);
  }
  // The rest: ambient dust, faint, reused from the dust shape's positions.
  while (i < count) {
    put(dust.position[i * 3], dust.position[i * 3 + 1], dust.position[i * 3 + 2], dust.style[i * 4], 0.08, 0.8, 0);
  }

  // Shuffle so the Earth / dust split doesn't correlate with aRand.
  shuffle(position, style, count, rand);
  return { position, style, joined: onSphere };
}

function shuffle(position, style, count, rand) {
  for (let a = count - 1; a > 0; a--) {
    const b = Math.floor(rand() * (a + 1));
    for (let c = 0; c < 3; c++) {
      const t = position[a * 3 + c];
      position[a * 3 + c] = position[b * 3 + c];
      position[b * 3 + c] = t;
    }
    for (let c = 0; c < 4; c++) {
      const t = style[a * 4 + c];
      style[a * 4 + c] = style[b * 4 + c];
      style[b * 4 + c] = t;
    }
  }
}
