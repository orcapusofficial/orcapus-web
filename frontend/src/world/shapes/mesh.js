/**
 * The AI-era neural mesh: nodes on five concentric Fibonacci shells (a layered
 * network curved onto a sphere-like lattice). Edges join each node to its two
 * nearest nodes in the next shell and its nearest neighbour in its own shell.
 *
 * The held core (MESH.hold of the nodes, nearest the centre) is assigned the
 * particles whose aRand < MESH.hold, so the Chapter I remnant (lowest aRand)
 * becomes the first part of the mesh, and the same particles are what stays
 * when the rest dissolves.
 *
 * style.w carries the node's hash (drift timing in the dissolve).
 * Returns edges for one LineSegments as well.
 */
import { gauss } from './gauss';

export const MESH = { hold: 0.06 };
const RADII = [0.42, 0.66, 0.88, 1.08, 1.26];

export function buildMesh(count, rand, aRand, { nodes: nodeTarget, maxEdges }) {
  // Nodes
  const sw = RADII.reduce((s, r) => s + r * r, 0);
  const nodes = [];
  RADII.forEach((r, layer) => {
    const n = Math.max(6, Math.round((nodeTarget * r * r) / sw));
    const golden = Math.PI * (3 - Math.sqrt(5));
    const turn = rand() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const y = 1 - (2 * (k + 0.5)) / n;
      const rr = Math.sqrt(1 - y * y);
      const phi = k * golden + turn + (rand() - 0.5) * 0.3;
      const rad = r * (1 + (rand() - 0.5) * 0.1);
      nodes.push({
        p: [Math.cos(phi) * rr * rad, y * rad, Math.sin(phi) * rr * rad],
        layer,
        hash: rand(),
        green: rand() < 0.25,
        core: false,
      });
    }
  });
  const len = (n) => Math.hypot(n.p[0], n.p[1], n.p[2]);
  const byDepth = nodes.map((_, i) => i).sort((a, b) => len(nodes[a]) - len(nodes[b]));
  const coreCount = Math.max(5, Math.round(nodes.length * MESH.hold));
  for (let k = 0; k < coreCount; k++) nodes[byDepth[k]].core = true;

  // Edges
  const d2 = (a, b) => {
    const x = a.p[0] - b.p[0];
    const y = a.p[1] - b.p[1];
    const z = a.p[2] - b.p[2];
    return x * x + y * y + z * z;
  };
  const nearest = (i, k, ok) => {
    const best = [];
    for (let j = 0; j < nodes.length; j++) {
      if (j === i || !ok(nodes[j])) continue;
      best.push([d2(nodes[i], nodes[j]), j]);
    }
    best.sort((a, b) => a[0] - b[0]);
    return best.slice(0, k).map((x) => x[1]);
  };
  const seen = new Set();
  const coreEdges = [];
  const otherEdges = [];
  const add = (a, b) => {
    const key = a < b ? a * 100000 + b : b * 100000 + a;
    if (seen.has(key)) return;
    seen.add(key);
    (nodes[a].core && nodes[b].core ? coreEdges : otherEdges).push([a, b]);
  };
  nodes.forEach((n, i) => {
    nearest(i, 2, (m) => m.layer === n.layer + 1).forEach((j) => add(i, j));
    nearest(i, 1, (m) => m.layer === n.layer).forEach((j) => add(i, j));
    if (n.core) nearest(i, 2, (m) => m.core).forEach((j) => add(i, j));
  });
  // Keep every core edge; shuffle the rest so a cap thins evenly.
  for (let a = otherEdges.length - 1; a > 0; a--) {
    const b = Math.floor(rand() * (a + 1));
    [otherEdges[a], otherEdges[b]] = [otherEdges[b], otherEdges[a]];
  }
  const edges = coreEdges.concat(otherEdges).slice(0, maxEdges);
  const keptOther = edges.filter(([a, b]) => !(nodes[a].core && nodes[b].core));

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

  // Particles
  const position = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const coreNodes = nodes.filter((n) => n.core);
  const otherNodes = nodes.filter((n) => !n.core);
  for (let i = 0; i < count; i++) {
    let x;
    let y;
    let z;
    let cm;
    let br;
    let sz;
    let hash;
    if (aRand[i] < MESH.hold) {
      const n = coreNodes[Math.floor(rand() * coreNodes.length)];
      const s = rand() < 0.85 ? 0.02 : 0.06;
      x = n.p[0] + gauss(rand) * s;
      y = n.p[1] + gauss(rand) * s;
      z = n.p[2] + gauss(rand) * s;
      cm = rand() < 0.4 ? 1 : 0;
      br = 0.65 + rand() * 0.3;
      sz = 1;
      hash = n.hash;
    } else if (rand() < 0.22 && keptOther.length) {
      // dust along an edge
      const [a, b] = keptOther[Math.floor(rand() * keptOther.length)];
      const t = rand();
      const A = nodes[a].p;
      const B = nodes[b].p;
      x = A[0] + (B[0] - A[0]) * t + gauss(rand) * 0.006;
      y = A[1] + (B[1] - A[1]) * t + gauss(rand) * 0.006;
      z = A[2] + (B[2] - A[2]) * t + gauss(rand) * 0.006;
      cm = rand() < 0.15 ? 1 : 0;
      br = 0.16 + rand() * 0.08;
      sz = 0.7;
      hash = nodes[a].hash;
    } else {
      const n = otherNodes[Math.floor(rand() * otherNodes.length)];
      const halo = rand() < 0.15;
      const s = halo ? 0.06 : 0.02;
      x = n.p[0] + gauss(rand) * s;
      y = n.p[1] + gauss(rand) * s;
      z = n.p[2] + gauss(rand) * s;
      cm = n.green ? (rand() < 0.7 ? 1 : 0) : rand() < 0.05 ? 1 : 0;
      br = halo ? 0.2 : 0.42 + rand() * 0.3;
      sz = 0.9;
      hash = n.hash;
    }
    position[i * 3] = x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = z;
    style[i * 4] = cm;
    style[i * 4 + 1] = br;
    style[i * 4 + 2] = sz;
    style[i * 4 + 3] = hash;
  }

  return {
    position,
    style,
    joined: count,
    edges: { position: ePos, t: eT, rand: eRand, core: eCore, hash: eHash, hash2: eHash2, count: E, core_count: coreEdges.length },
    nodeCount: nodes.length,
  };
}
