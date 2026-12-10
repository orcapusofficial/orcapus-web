/**
 * Chapter II · the AI era: a brain built as a neural network.
 *
 * Side-view profile = union of ellipses (cerebrum, frontal, occipital and
 * temporal lobes, cerebellum, stem), extruded into two hemispheres with a
 * narrow fissure, folds drawn as wavy contour lines on the surface, and the
 * silhouette traced. The whole brain is turned slightly (seen a little from
 * above and the front) so both hemispheres read. Front is +x.
 *
 * Nodes sit on the hemisphere surfaces; edges join near neighbours (one
 * LineSegments, capped). The held core (BRAIN.hold of the nodes, near the top
 * of the midline) gets the lowest-aRand particles: Chapter I's remnant dot
 * divides into these first, and they are what stays after the dissolve.
 *
 * Sparkles: four-point stars (✦) around the brain, given to the highest-aRand
 * particles. style.w = 2 + order (pop-in order); alt = the star's centre.
 * Everything else: style.w = node hash (dissolve timing).
 */
import { gauss } from './gauss';

export const BRAIN = { hold: 0.06, sparkleShare: 0.16 };

const LOBES = [
  // cx, cy, rx, ry, depth (half-thickness of a hemisphere)
  [0.0, 0.2, 1.0, 0.62, 0.6], // cerebrum
  [0.56, 0.1, 0.52, 0.52, 0.5], // frontal
  [-0.64, 0.1, 0.46, 0.5, 0.45], // occipital
  [0.2, -0.3, 0.6, 0.28, 0.42], // temporal
];
const CEREBELLUM = [-0.62, -0.5, 0.38, 0.22, 0.4];
const GAP = 0.085;

// The lateral (Sylvian) groove between the temporal lobe and the rest.
const groove = (x, y) => {
  if (x < -0.1 || x > 0.82) return 1;
  const gy = -0.1 - (x + 0.1) * 0.16;
  return Math.abs(y - gy);
};

const depthIn = (x, y, e) => {
  const q = ((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2;
  return q < 1 ? e[4] * Math.sqrt(1 - q) : -1;
};
const cerebrumDepth = (x, y) => Math.max(...LOBES.map((e) => depthIn(x, y, e)));
const cerebellumDepth = (x, y) => depthIn(x, y, CEREBELLUM);

// View: turn 32° about the vertical, tip 16° toward the viewer.
const RY = -0.42;
const RX = 0.4;
const view = ([x, y, z]) => {
  const x1 = x * Math.cos(RY) + z * Math.sin(RY);
  const z1 = -x * Math.sin(RY) + z * Math.cos(RY);
  const y2 = y * Math.cos(RX) - z1 * Math.sin(RX);
  const z2 = y * Math.sin(RX) + z1 * Math.cos(RX);
  return [x1, y2 + 0.05, z2];
};

const fold = (x, y, z) => Math.sin(7.5 * x + 2.2 * Math.sin(5.1 * y + z * 2.0)) + Math.sin(6.8 * y + 2.0 * Math.sin(4.4 * x - z * 1.5));

/** A random point on a brain surface: { p (model space), side }. */
function surfacePoint(rand) {
  for (;;) {
    const x = -1.1 + rand() * 2.25;
    const y = -0.75 + rand() * 1.6;
    const dc = cerebrumDepth(x, y);
    if (dc > 0 && rand() < 0.88) {
      if (groove(x, y) < 0.035) continue;
      const side = rand() < 0.5 ? -1 : 1;
      return { p: [x, y, side * (GAP + dc * (0.9 + rand() * 0.1))], side };
    }
    const db = cerebellumDepth(x, y);
    if (db > 0 && dc <= 0.05) {
      const side = rand() < 0.5 ? -1 : 1;
      return { p: [x, y, side * (0.02 + db * (0.85 + rand() * 0.15))], side: 0, cb: true };
    }
  }
}

/** A point on the silhouette (profile boundary), at a shallow depth. */
function outlinePoint(rand) {
  const th = rand() * Math.PI * 2;
  const dx = Math.cos(th);
  const dy = Math.sin(th);
  const inside = (x, y) => cerebrumDepth(x, y) > 0 || cerebellumDepth(x, y) > 0;
  let r = 0;
  for (let k = 0; k < 80; k++) {
    const rr = 1.5 - k * 0.0187;
    if (inside(dx * rr, dy * rr + 0.05)) {
      r = rr;
      break;
    }
  }
  const side = rand() < 0.5 ? -1 : 1;
  return [dx * r, dy * r + 0.05, side * (GAP + rand() * 0.1)];
}

export function buildBrain(count, rand, aRand, { nodes: nodeTarget, maxEdges, sparkles: starCount }) {
  // Nodes: spread over the surfaces, kept apart.
  const nodes = [];
  const minD = 0.11;
  let tries = 0;
  while (nodes.length < nodeTarget && tries++ < nodeTarget * 60) {
    const { p, side } = surfacePoint(rand);
    if (nodes.some((n) => (n.m[0] - p[0]) ** 2 + (n.m[1] - p[1]) ** 2 + (n.m[2] - p[2]) ** 2 < minD * minD)) continue;
    nodes.push({ m: p, p: view(p), side, hash: rand(), green: rand() < 0.22, core: false });
  }
  // Core: nearest the top of the midline.
  const anchor = [0.05, 0.62, 0];
  const dA = (n) => (n.m[0] - anchor[0]) ** 2 + (n.m[1] - anchor[1]) ** 2 + (n.m[2] * 0.6) ** 2;
  const byA = nodes.map((_, i) => i).sort((a, b) => dA(nodes[a]) - dA(nodes[b]));
  const coreCount = Math.max(6, Math.round(nodes.length * BRAIN.hold));
  for (let k = 0; k < coreCount; k++) nodes[byA[k]].core = true;

  // Edges: 3 nearest on the same side; a few across the fissure; core-to-core.
  const d2 = (a, b) => (a.m[0] - b.m[0]) ** 2 + (a.m[1] - b.m[1]) ** 2 + (a.m[2] - b.m[2]) ** 2;
  const nearest = (i, k, ok) => {
    const best = [];
    for (let j = 0; j < nodes.length; j++) if (j !== i && ok(nodes[j])) best.push([d2(nodes[i], nodes[j]), j]);
    best.sort((a, b) => a[0] - b[0]);
    return best.slice(0, k).map((x) => x[1]);
  };
  const seen = new Set();
  const coreEdges = [];
  const other = [];
  const add = (a, b) => {
    const key = a < b ? a * 100000 + b : b * 100000 + a;
    if (seen.has(key)) return;
    seen.add(key);
    (nodes[a].core && nodes[b].core ? coreEdges : other).push([a, b]);
  };
  nodes.forEach((n, i) => {
    nearest(i, 3, (m) => m.side === n.side).forEach((j) => add(i, j));
    if (n.side !== 0 && n.m[1] > 0.3 && rand() < 0.18) nearest(i, 1, (m) => m.side === -n.side).forEach((j) => add(i, j));
    if (n.core) nearest(i, 2, (m) => m.core).forEach((j) => add(i, j));
  });
  for (let a = other.length - 1; a > 0; a--) {
    const b = Math.floor(rand() * (a + 1));
    [other[a], other[b]] = [other[b], other[a]];
  }
  const edges = coreEdges.concat(other).slice(0, maxEdges);
  const E = edges.length;
  const ePos = new Float32Array(E * 6);
  const eT = new Float32Array(E * 2);
  const eRand = new Float32Array(E * 2);
  const eCore = new Float32Array(E * 2);
  const eHash = new Float32Array(E * 2);
  const eHash2 = new Float32Array(E * 2);
  edges.forEach(([a, b], k) => {
    const r = rand();
    const core = nodes[a].core && nodes[b].core ? 1 : 0;
    [a, b].forEach((n, end) => {
      const v = k * 2 + end;
      ePos.set(nodes[n].p, v * 3);
      eT[v] = end;
      eRand[v] = r;
      eCore[v] = core;
      eHash[v] = nodes[n].hash;
      eHash2[v] = nodes[end ? a : b].hash;
    });
  });

  // Sparkle stars around the brain.
  const stars = [];
  let guard = 0;
  while (stars.length < starCount && guard++ < 6000) {
    const c = [(rand() * 2 - 1) * 2.3, (rand() * 2 - 1) * 1.45, (rand() - 0.5) * 0.6];
    const [mx, my] = [c[0], c[1] - 0.05];
    if ((mx / 1.35) ** 2 + (my / 1.05) ** 2 < 1) continue; // keep the brain clear
    if (stars.some((s) => Math.hypot(s.c[0] - c[0], s.c[1] - c[1]) < 0.32)) continue;
    stars.push({ c, r: 0.06 + rand() * 0.12, order: rand(), green: rand() < 0.2 });
  }
  stars.sort((a, b) => a.order - b.order);

  // Particles.
  const position = new Float32Array(count * 3);
  const alt = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const coreNodes = nodes.filter((n) => n.core);
  const otherNodes = nodes.filter((n) => !n.core);
  const otherEdges = edges.filter(([a, b]) => !(nodes[a].core && nodes[b].core));
  const sparkleCut = 1 - BRAIN.sparkleShare;
  let sparkleN = 0;
  for (let i = 0; i < count; i++) {
    let p;
    let st;
    let q = null;
    if (aRand[i] < BRAIN.hold) {
      const n = coreNodes[Math.floor(rand() * coreNodes.length)];
      const s = rand() < 0.85 ? 0.018 : 0.05;
      p = [n.p[0] + gauss(rand) * s, n.p[1] + gauss(rand) * s, n.p[2] + gauss(rand) * s];
      st = [rand() < 0.45 ? 1 : 0, 0.7 + rand() * 0.25, 1, n.hash];
    } else if (aRand[i] >= sparkleCut && stars.length) {
      // ✦: |x|^(2/3) + |y|^(2/3) <= r^(2/3), filled, denser toward the middle.
      const star = stars[Math.floor(rand() * stars.length)];
      let x;
      let y;
      do {
        x = (rand() * 2 - 1) * star.r;
        y = (rand() * 2 - 1) * star.r;
      } while (Math.abs(x) ** (2 / 3) + Math.abs(y) ** (2 / 3) > star.r ** (2 / 3));
      p = [star.c[0] + x, star.c[1] + y, star.c[2]];
      q = star.c;
      st = [star.green ? 1 : 0, 0.55 + rand() * 0.3, 0.9, 2 + star.order * 0.98];
      sparkleN++;
    } else {
      const pick = rand();
      if (pick < 0.24) {
        const n = otherNodes[Math.floor(rand() * otherNodes.length)];
        const s = rand() < 0.85 ? 0.016 : 0.045;
        p = [n.p[0] + gauss(rand) * s, n.p[1] + gauss(rand) * s, n.p[2] + gauss(rand) * s];
        st = [n.green ? (rand() < 0.7 ? 1 : 0) : rand() < 0.05 ? 1 : 0, 0.36 + rand() * 0.26, 0.85, n.hash];
      } else if (pick < 0.72) {
        // fold lines on the surface (the cerebellum is finely striped)
        let sp;
        let f;
        do {
          sp = surfacePoint(rand);
          const [x, y, z] = sp.p;
          f = sp.cb ? Math.sin(46 * y + 3 * x) * 1.4 : fold(x, y, z);
        } while (Math.abs(f) > 0.11);
        p = view(sp.p);
        st = [rand() < 0.1 ? 1 : 0, 0.4 + rand() * 0.14, 0.8, rand()];
      } else if (pick < 0.88) {
        p = view(outlinePoint(rand));
        st = [rand() < 0.12 ? 1 : 0, 0.45 + rand() * 0.2, 0.85, rand()];
      } else {
        const [a, b] = otherEdges[Math.floor(rand() * otherEdges.length)];
        const t = rand();
        const A = nodes[a].p;
        const B = nodes[b].p;
        p = [0, 1, 2].map((c) => A[c] + (B[c] - A[c]) * t + gauss(rand) * 0.005);
        st = [rand() < 0.15 ? 1 : 0, 0.16 + rand() * 0.08, 0.7, nodes[a].hash];
      }
    }
    position.set(p, i * 3);
    alt.set(q || p, i * 3);
    style.set(st, i * 4);
  }

  return {
    position,
    alt,
    style,
    joined: count,
    sparkleN,
    edges: { position: ePos, t: eT, rand: eRand, core: eCore, hash: eHash, hash2: eHash2, count: E },
  };
}
