/**
 * Chapter IV · the Earth becomes the O, then the wordmark.
 *
 * Built from the full Earth (every particle on the sphere, canonical
 * orientation: no spin, no tilt) and the logo samples:
 *   crescent  the Earth's left-limb particles (the rim-lit ones) → green
 *             crescent pixels, paired by angle, so they slide outward
 *   letters   the Earth's back-hemisphere particles → "rcapus"
 *   ring      everything else → the white O, paired by angle around the O's
 *             centre, so particles stream straight onto the outline
 *
 * oring  crescent + ring in place; letter particles wait in a faint stream
 *        to the right of the wordmark
 * logo   the full wordmark (letters stream in from the right, in order)
 *
 * Positions are [u, v, 0] in the crop box (u right, v down); the World maps
 * them onto the <img> box on screen.
 */
import { gauss } from './gauss';

export const LOGO_SHARE = { crescent: 0.08, letters: 0.5 };

export function buildLogo(count, rand, earth, samples) {
  const P = earth.position;
  const { cres, ring, letters, center, aspect, pixel } = samples;
  const [uc, vc] = center;

  const all = Array.from({ length: count }, (_, i) => i);
  const used = new Uint8Array(count);
  const nCres = Math.round(count * LOGO_SHARE.crescent);
  const nLet = Math.round(count * LOGO_SHARE.letters);
  const cresIdx = all.filter((i) => P[i * 3 + 2] > -0.35).sort((a, b) => P[a * 3] - P[b * 3]).slice(0, nCres);
  cresIdx.forEach((i) => (used[i] = 1));
  const letIdx = all.filter((i) => !used[i]).sort((a, b) => P[a * 3 + 2] - P[b * 3 + 2]).slice(0, nLet);
  letIdx.forEach((i) => (used[i] = 1));
  const ringIdx = all.filter((i) => !used[i]);

  const pickN = (arr, n) => {
    const out = [];
    const m = arr.length / 3;
    for (let k = 0; k < n; k++) {
      const j = Math.floor(rand() * m) * 3;
      out.push([arr[j] + (rand() - 0.5) * pixel, arr[j + 1] + (rand() - 0.5) * (pixel / aspect), arr[j + 2]]);
    }
    return out;
  };
  const tAngle = (t) => Math.atan2(-(t[1] - vc) * aspect, t[0] - uc);
  const pAngle = (i) => Math.atan2(P[i * 3 + 1], P[i * 3]);

  const oring = { position: new Float32Array(count * 3), style: new Float32Array(count * 4), joined: count };
  const logo = { position: new Float32Array(count * 3), style: new Float32Array(count * 4), joined: count };
  const put = (shape, i, u, v, st) => {
    shape.position.set([u, v, 0], i * 3);
    shape.style.set(st, i * 4);
  };

  // Crescent and ring: paired by angle; identical in both shapes.
  [
    [cresIdx, cres, (b) => [1, 0.15 + b * 0.85, 0.85, 0]],
    [ringIdx, ring, (b) => [0, 0.82 * b, 0.85, 0]],
  ].forEach(([idx, src, styleOf]) => {
    const targets = pickN(src, idx.length).sort((a, b) => tAngle(a) - tAngle(b));
    const parts = idx.slice().sort((a, b) => pAngle(a) - pAngle(b));
    parts.forEach((i, k) => {
      const t = targets[k];
      put(oring, i, t[0], t[1], styleOf(t[2]));
      put(logo, i, t[0], t[1], styleOf(t[2]));
    });
  });

  // Letters: sorted left to right; they wait in a stream to the right.
  const lt = pickN(letters, letIdx.length).sort((a, b) => a[0] - b[0]);
  letIdx.forEach((i, k) => {
    const t = lt[k];
    put(logo, i, t[0], t[1], [0, 0.78 * t[2], 0.85, 0]);
    put(oring, i, 1.04 + (k / letIdx.length) * 0.75 + rand() * 0.02, 0.5 + gauss(rand) * 0.09, [0, 0.1, 0.7, 0]);
  });

  return { oring, logo };
}
