/**
 * The quantum-era probability cloud: a bright core, three tilted orbital rings
 * and soft p-orbital-like lobes. Every particle has a second position (alt):
 * ring particles on the far side of their ring, lobe particles in the
 * opposite lobe, core particles elsewhere in the core. The shader flickers
 * between the two (superposition).
 *
 * Ring particles are stored in ring-local coordinates (a circle in the XZ
 * plane); style.w = 2, 3 or 4 picks the ring's rotation matrix at runtime.
 */
import { gauss } from './gauss';

export const QUANTUM = {
  ringRadius: 1.05,
  // Each ring's tilt (Euler, order YXZ: tip the ring by x, then turn it about the vertical by y; radians) and spin speed (rad/s at ringSpeed 1).
  rings: [
    { tilt: [1.05, 0.35, 0.0], speed: 0.42 },
    { tilt: [1.05, 2.44, 0.0], speed: -0.27 },
    { tilt: [1.05, 4.53, 0.0], speed: 0.61 },
  ],
};

export function buildQuantum(count, rand) {
  const position = new Float32Array(count * 3);
  const alt = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const R = QUANTUM.ringRadius;

  // Lobe axes: three orthogonal directions, turned off the screen axes.
  const axes = [
    [0.8, 0.35, 0.49],
    [-0.42, 0.9, 0.1],
    [-0.42, -0.25, 0.87],
  ].map((v) => {
    const l = Math.hypot(...v);
    return v.map((c) => c / l);
  });
  const perp = (a) => {
    const t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = [a[1] * t[2] - a[2] * t[1], a[2] * t[0] - a[0] * t[2], a[0] * t[1] - a[1] * t[0]];
    const lu = Math.hypot(...u);
    const uu = u.map((c) => c / lu);
    const v = [a[1] * uu[2] - a[2] * uu[1], a[2] * uu[0] - a[0] * uu[2], a[0] * uu[1] - a[1] * uu[0]];
    return [uu, v];
  };
  const frames = axes.map((a) => [a, ...perp(a)]);

  const coreN = Math.floor(count * 0.1);
  const ringN = Math.floor(count * 0.12);
  for (let i = 0; i < count; i++) {
    let p;
    let q;
    let cm;
    let br;
    let sz;
    let tag = 0;
    if (i < coreN) {
      p = [gauss(rand) * 0.1, gauss(rand) * 0.1, gauss(rand) * 0.1];
      q = [gauss(rand) * 0.1, gauss(rand) * 0.1, gauss(rand) * 0.1];
      cm = rand() < 0.5 ? 1 : 0;
      br = 0.7 + rand() * 0.3;
      sz = 1.1;
    } else if (i < coreN + ringN * 3) {
      const ring = Math.floor((i - coreN) / ringN);
      const th = rand() * Math.PI * 2;
      const th2 = th + Math.PI + (rand() - 0.5) * 0.6;
      const dr = gauss(rand) * 0.012;
      const dy = gauss(rand) * 0.012;
      p = [Math.cos(th) * (R + dr), dy, Math.sin(th) * (R + dr)];
      q = [Math.cos(th2) * (R + dr), dy, Math.sin(th2) * (R + dr)];
      cm = rand() < 0.2 ? 1 : 0;
      br = 0.45 + rand() * 0.2;
      sz = 0.85;
      tag = 2 + ring;
    } else {
      const [a, u, v] = frames[Math.floor(rand() * 3)];
      const s = rand() < 0.5 ? 1 : -1;
      const along = 0.55 + gauss(rand) * 0.2;
      const g1 = gauss(rand) * 0.2;
      const g2 = gauss(rand) * 0.2;
      p = [0, 1, 2].map((c) => a[c] * s * along + u[c] * g1 + v[c] * g2);
      q = p.map((c) => -c + gauss(rand) * 0.03);
      cm = rand() < 0.12 ? 1 : 0;
      br = 0.28 + rand() * 0.16;
      sz = 0.9;
    }
    position.set(p, i * 3);
    alt.set(q, i * 3);
    style[i * 4] = cm;
    style[i * 4 + 1] = br;
    style[i * 4 + 2] = sz;
    style[i * 4 + 3] = tag;
  }
  return { position, alt, style, joined: count };
}
