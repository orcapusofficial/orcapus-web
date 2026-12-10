/**
 * Chapter VI · Products: a small Orcapus O at the centre (white ring + green
 * crescent, from logo.png's own pixels) with each product's mark as a moon.
 *
 *   style.x   0..1 white → green, or 2 + i = product i's brand colour
 *   style.w   0 for the O, 1 for the dim field (world units), 2 + i for
 *             product i's mark
 *   position  O: relative to the O's centre, in crescent radii.
 *             Moon: the mark's local shape (1 unit tall); the shader places it
 *             at the moon's live position (World computes the orbits).
 * The rest of the particles stay as a dim field around them.
 */
import { gauss } from './gauss';

export const ORBIT = { oShare: 0.3, moonShare: 0.14, maxMoons: 4 };

export function buildOrbit(count, rand, dust, logo, marks) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const { cres, ring, center, aspect, rCres, pixel } = logo;
  const [uc, vc] = center;
  const toO = (u, v) => [(u - uc) / rCres, (-(v - vc) * aspect) / rCres];
  const moons = marks.slice(0, ORBIT.maxMoons);
  const nO = Math.floor(count * ORBIT.oShare);
  const nMoon = moons.length ? Math.floor(count * ORBIT.moonShare) : 0;
  const pick = (arr, stride) => Math.floor(rand() * (arr.length / stride)) * stride;
  const jit = pixel / rCres;
  for (let i = 0; i < count; i++) {
    let p;
    let st;
    if (i < nO) {
      const green = rand() < (cres.length / (cres.length + ring.length)) * 1.4;
      const src = green ? cres : ring;
      const j = pick(src, 3);
      const [x, y] = toO(src[j], src[j + 1]);
      p = [x + (rand() - 0.5) * jit, y + (rand() - 0.5) * jit, 0];
      st = green ? [1, 0.2 + src[j + 2] * 0.8, 0.85, 0] : [0, 0.75 * src[j + 2], 0.85, 0];
    } else if (i < nO + nMoon * moons.length) {
      const m = Math.floor((i - nO) / nMoon);
      const { pts, pixel: px } = moons[m];
      const j = pick(pts, 2);
      p = [pts[j] + (rand() - 0.5) * px, pts[j + 1] + (rand() - 0.5) * px, gauss(rand) * 0.01];
      st = [2 + m, 0.55 + rand() * 0.35, 0.9, 2 + m];
    } else {
      p = [dust.position[i * 3] * 0.8, dust.position[i * 3 + 1] * 0.8, dust.position[i * 3 + 2]];
      st = [0, 0.06 + rand() * 0.06, 0.7, 1];
    }
    position.set(p, i * 3);
    style.set(st, i * 4);
  }
  return { position, style, joined: nO + nMoon * moons.length, moons: moons.length };
}
