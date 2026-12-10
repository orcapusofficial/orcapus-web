/**
 * Chapter V · Principles. Three calm, ordered fields (the world stays dim so
 * the words lead):
 *
 * grid      Clarity: a precise lattice on the z = 0 plane: bright dots at the
 *           intersections, faint dotted lines between them. Local units; the
 *           World scales it to cover the viewport.
 * rings     Longevity: concentric rings around the focus point. position is
 *           the unit direction; style.w = the ring's phase. The shader expands
 *           every ring slowly outward on the clock (like tree rings / orbits).
 * converge  Purpose: particles stream from everywhere toward one bright green
 *           point. style.w = 0 for the point itself, 1 for a stream particle;
 *           alt = where its stream starts.
 */
import { gauss } from './gauss';

export const GRID = { halfW: 4, halfH: 2.25, step: 0.25 };

export function buildGrid(count, rand) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const { halfW, halfH, step } = GRID;
  const nx = Math.round((halfW * 2) / step) + 1;
  const ny = Math.round((halfH * 2) / step) + 1;
  const nodes = nx * ny;
  const nodeShare = Math.floor(count * 0.28);
  for (let i = 0; i < count; i++) {
    let x;
    let y;
    let st;
    if (i < nodeShare) {
      const k = i % nodes;
      x = -halfW + (k % nx) * step;
      y = -halfH + Math.floor(k / nx) * step;
      st = [((k * 7) % 23 === 0) ? 1 : 0, 0.5, 1, 0];
    } else {
      // dotted lines, evenly spaced along each line
      const horizontal = rand() < (halfW / (halfW + halfH));
      if (horizontal) {
        y = -halfH + Math.floor(rand() * ny) * step;
        x = -halfW + Math.round(rand() * halfW * 2 * 40) / 40;
      } else {
        x = -halfW + Math.floor(rand() * nx) * step;
        y = -halfH + Math.round(rand() * halfH * 2 * 40) / 40;
      }
      st = [0, 0.09, 0.7, 0];
    }
    position.set([x, y, 0], i * 3);
    style.set(st, i * 4);
  }
  return { position, style, joined: count };
}

export const RINGS = 16;

export function buildRings(count, rand) {
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const ring = Math.floor(rand() * RINGS);
    const a = rand() * Math.PI * 2;
    const j = gauss(rand) * 0.004;
    position.set([Math.cos(a) * (1 + j), Math.sin(a) * (1 + j), gauss(rand) * 0.02], i * 3);
    style.set([ring % 5 === 0 ? 1 : 0, 0.22 + rand() * 0.16, 0.85, (ring + rand() * 0.04) / RINGS], i * 4);
  }
  return { position, style, joined: count };
}

export function buildConverge(count, rand) {
  const position = new Float32Array(count * 3);
  const alt = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    if (rand() < 0.1) {
      const s = rand() < 0.7 ? 0.02 : 0.06;
      const p = [gauss(rand) * s, gauss(rand) * s, gauss(rand) * s];
      position.set(p, i * 3);
      alt.set(p, i * 3);
      style.set([1, 0.7 + rand() * 0.3, 1.1, 0], i * 4);
    } else {
      // Streams start on a wide shell, bunched into a few dozen directions.
      const lane = Math.floor(rand() * 48);
      const a = lane * 2.39996 + gauss(rand) * 0.05;
      const r = 1.7 + rand() * 1.9; // just beyond the view's edges
      position.set([gauss(rand) * 0.01, gauss(rand) * 0.01, 0], i * 3);
      alt.set([Math.cos(a) * r * 1.6, Math.sin(a) * r, (rand() - 0.5) * 1.5], i * 3);
      style.set([0, 0.32 + rand() * 0.28, 0.85, 1], i * 4);
    }
  }
  return { position, alt, style, joined: count };
}
