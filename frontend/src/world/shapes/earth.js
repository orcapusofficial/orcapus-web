/**
 * The Earth: points on a Fibonacci sphere, classified land / ocean with the
 * build-time land mask. Land is dense and bright (~30% green); ocean is sparse
 * and dim white. EARTH_SHARE of the particles form the sphere; the rest stay
 * as faint ambient dust (they join later, which is what the counter shows).
 *
 * `patches` (Our Products): dense caps of extra, finer and fainter particles
 * around each product's impact site, so the crater close-up stays
 * fine-grained. They come out of the ocean sampling (same total count), and
 * are faint enough that the globe looks unchanged from normal distance.
 */
import { isLand } from '../landMask';

export const EARTH_SHARE = 0.7;
const OCEAN_KEEP = 0.2; // fraction of ocean candidates kept
const PATCH_CAP = 0.4; // default detail patch radius (radians)

export function buildEarth(count, rand, dust, share = EARTH_SHARE, patches = []) {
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

  const patchTotal = patches.reduce((a, pt) => a + pt.count, 0);
  const landCount = Math.min(land.length / 3, onSphere - patchTotal);
  for (let k = 0; k < landCount; k++) {
    put(land[k * 3], land[k * 3 + 1], land[k * 3 + 2], rand() < 0.3 ? 1 : 0, 0.62 + rand() * 0.3, 1, 1);
  }
  // Detail patches: uniform over a cap around each site.
  patches.forEach(({ dir, count: n, cap = PATCH_CAP }) => {
    const [dx, dy, dz] = dir;
    // A basis around the site.
    const ax = Math.abs(dy) < 0.9 ? 0 : 1;
    const ay = Math.abs(dy) < 0.9 ? 1 : 0;
    let b1x = dy * 0 - dz * ay;
    let b1y = dz * ax - dx * 0;
    let b1z = dx * ay - dy * ax;
    const l1 = Math.hypot(b1x, b1y, b1z);
    b1x /= l1;
    b1y /= l1;
    b1z /= l1;
    const b2x = dy * b1z - dz * b1y;
    const b2y = dz * b1x - dx * b1z;
    const b2z = dx * b1y - dy * b1x;
    const cosCap = Math.cos(cap);
    for (let k = 0; k < n; k++) {
      const ct = 1 - rand() * (1 - cosCap);
      const st = Math.sqrt(1 - ct * ct);
      const ph = rand() * Math.PI * 2;
      const cx = Math.cos(ph) * st;
      const sy = Math.sin(ph) * st;
      const x = dx * ct + b1x * cx + b2x * sy;
      const y = dy * ct + b1y * cx + b2y * sy;
      const z = dz * ct + b1z * cx + b2z * sy;
      const lat = (Math.asin(y) * 180) / Math.PI;
      const lon = (Math.atan2(x, z) * 180) / Math.PI;
      if (isLand(lon, lat)) put(x, y, z, rand() < 0.3 ? 1 : 0, 0.3 + rand() * 0.14, 0.7, 1); // land as on the globe: 30% green
      else put(x, y, z, 0, 0.08 + rand() * 0.05, 0.65, 1);
    }
  });
  // Evenly thinned ocean to fill the rest of the sphere.
  const need = onSphere - landCount - patchTotal;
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
