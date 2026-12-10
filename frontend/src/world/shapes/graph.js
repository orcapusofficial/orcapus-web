/**
 * Chapter II · the knowledge graph the brain opens out into.
 *
 * Clusters branch outward from a root cluster (a tree, plus a few cross links
 * between neighbouring clusters, so it reads as a graph). Each cluster is a
 * handful of nodes joined to each other; parent and child clusters are joined
 * node to node. Everything has a birth time in [0, 1]: the root is born at 0,
 * then clusters sprout in breadth-first order, so as `grow` runs 0 → 1 the
 * graph spreads outward, and since each ring of clusters is larger than the
 * last, it grows faster and faster.
 *
 * The root cluster's nodes get the lowest-aRand particles (the brain's held
 * core): they are what stays after the dissolve and what Chapter III expands.
 *
 * Particles:
 *   position  the particle's place (on a node, along a link, or in a cluster's halo)
 *   alt       where it sprouts from (its parent cluster's centre)
 *   style.w   floor(birth * 1000) + node hash × 0.999 (hash = dissolve timing)
 *
 * Edges (for the shared LineSegments): final positions, sprout origin, birth.
 */
import { gauss } from './gauss';

export function buildGraph(count, rand, aRand, hold, { clusters: clusterTarget, maxEdges }) {
  // Clusters: breadth-first tree, flattened in depth so it spreads across the screen.
  const clusters = [{ c: [0, 0, 0], parent: -1, depth: 0, dir: [1, 0, 0] }];
  for (let k = 0; k < clusters.length && clusters.length < clusterTarget; k++) {
    const pc = clusters[k];
    const kids = k === 0 ? 5 : 2 + Math.floor(rand() * 2.4);
    for (let j = 0; j < kids && clusters.length < clusterTarget; j++) {
      let dir;
      if (k === 0) {
        const a = (j / kids) * Math.PI * 2 + rand() * 0.5;
        dir = [Math.cos(a), Math.sin(a) * 0.75, (rand() - 0.5) * 0.5];
      } else {
        const a = Math.atan2(pc.dir[1], pc.dir[0]) + (rand() - 0.5) * 1.6;
        dir = [Math.cos(a), Math.sin(a) * 0.8, (rand() - 0.5) * 0.6];
      }
      const len = Math.hypot(...dir);
      dir = dir.map((v) => v / len);
      const dist = 0.42 + rand() * 0.22;
      const c = pc.c.map((v, i) => v + dir[i] * dist * (i === 2 ? 0.5 : 1));
      // Keep clusters apart.
      if (clusters.some((o) => Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) < 0.3)) continue;
      clusters.push({ c, parent: k, depth: pc.depth + 1, dir });
    }
  }
  const C = clusters.length;
  clusters.forEach((cl, i) => {
    cl.birth = i === 0 ? 0 : 0.04 + (i / C) * 0.9;
  });

  // Nodes.
  const nodes = [];
  clusters.forEach((cl, ci) => {
    const n = ci === 0 ? 14 : 5 + Math.floor(rand() * 7);
    const r = ci === 0 ? 0.16 : 0.08 + rand() * 0.06;
    for (let k = 0; k < n; k++) {
      nodes.push({
        p: [cl.c[0] + gauss(rand) * r, cl.c[1] + gauss(rand) * r, cl.c[2] + gauss(rand) * r * 0.6],
        cluster: ci,
        birth: cl.birth + (ci === 0 ? 0 : rand() * 0.03),
        hash: ci === 0 ? 0 : rand(),
        core: ci === 0,
        green: rand() < 0.25,
      });
    }
  });
  const origin = (n) => (n.cluster === 0 ? n.p : clusters[clusters[n.cluster].parent].c);

  // Edges: core first, then parent ↔ child links, then inside clusters, then cross links.
  const d2 = (a, b) => (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2;
  const byCluster = clusters.map(() => []);
  nodes.forEach((n, i) => byCluster[n.cluster].push(i));
  const seen = new Set();
  const lists = [[], [], [], []];
  const add = (a, b, tier) => {
    if (a === b) return;
    const key = a < b ? a * 100000 + b : b * 100000 + a;
    if (seen.has(key)) return;
    seen.add(key);
    lists[tier].push([a, b]);
  };
  const nearestIn = (i, pool, k) =>
    pool
      .filter((j) => j !== i)
      .map((j) => [d2(nodes[i], nodes[j]), j])
      .sort((a, b) => a[0] - b[0])
      .slice(0, k)
      .map((x) => x[1]);
  byCluster.forEach((pool, ci) => {
    pool.forEach((i) => nearestIn(i, pool, 2).forEach((j) => add(i, j, ci === 0 ? 0 : 2)));
    if (ci > 0) {
      const parentPool = byCluster[clusters[ci].parent];
      const links = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < links; k++) {
        const i = pool[Math.floor(rand() * pool.length)];
        nearestIn(i, parentPool, 1).forEach((j) => add(i, j, 1));
      }
    }
  });
  clusters.forEach((cl, ci) => {
    if (ci === 0 || rand() > 0.35) return;
    let best = -1;
    let bd = 1e9;
    clusters.forEach((o, oj) => {
      if (oj === ci || oj === cl.parent || o.parent === ci) return;
      const d = Math.hypot(o.c[0] - cl.c[0], o.c[1] - cl.c[1]);
      if (d < bd) {
        bd = d;
        best = oj;
      }
    });
    if (best >= 0 && bd < 0.75) {
      const i = byCluster[ci][0];
      nearestIn(i, byCluster[best], 1).forEach((j) => add(i, j, 3));
    }
  });
  const edges = lists.flat().slice(0, maxEdges);
  const E = edges.length;
  const ePos = new Float32Array(E * 6);
  const eOrigin = new Float32Array(E * 6);
  const eBirth = new Float32Array(E * 2);
  const eT = new Float32Array(E * 2);
  const eRand = new Float32Array(E * 2);
  const eCore = new Float32Array(E * 2);
  const eHash = new Float32Array(E * 2);
  const eHash2 = new Float32Array(E * 2);
  edges.forEach(([a, b], k) => {
    const r = rand();
    const core = nodes[a].core && nodes[b].core ? 1 : 0;
    const birth = Math.max(nodes[a].birth, nodes[b].birth) + 0.01;
    [a, b].forEach((n, end) => {
      const v = k * 2 + end;
      ePos.set(nodes[n].p, v * 3);
      eOrigin.set(origin(nodes[n]), v * 3);
      eBirth[v] = core ? 0 : birth;
      eT[v] = end;
      eRand[v] = r;
      eCore[v] = core;
      eHash[v] = nodes[n].hash;
      eHash2[v] = nodes[end ? a : b].hash;
    });
  });

  // Particles.
  const position = new Float32Array(count * 3);
  const alt = new Float32Array(count * 3);
  const style = new Float32Array(count * 4);
  const coreNodes = nodes.filter((n) => n.core);
  const otherNodes = nodes.filter((n) => !n.core);
  const otherEdges = edges.filter(([a, b]) => !(nodes[a].core && nodes[b].core));
  const pack = (birth, hash) => Math.floor(birth * 1000) + Math.min(hash, 0.999);
  const born = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    let p;
    let o;
    let st;
    let birth;
    if (aRand[i] < hold) {
      const n = coreNodes[Math.floor(rand() * coreNodes.length)];
      const s = rand() < 0.85 ? 0.016 : 0.045;
      p = [n.p[0] + gauss(rand) * s, n.p[1] + gauss(rand) * s, n.p[2] + gauss(rand) * s];
      o = p;
      birth = 0;
      st = [rand() < 0.45 ? 1 : 0, 0.7 + rand() * 0.25, 1, 0];
    } else {
      const pick = rand();
      if (pick < 0.6) {
        const n = otherNodes[Math.floor(rand() * otherNodes.length)];
        const s = rand() < 0.8 ? 0.014 : 0.04;
        p = [n.p[0] + gauss(rand) * s, n.p[1] + gauss(rand) * s, n.p[2] + gauss(rand) * s];
        o = origin(n);
        birth = n.birth;
        st = [n.green ? (rand() < 0.7 ? 1 : 0) : rand() < 0.06 ? 1 : 0, 0.4 + rand() * 0.3, 0.9, n.hash];
      } else if (pick < 0.85 && otherEdges.length) {
        const [a, b] = otherEdges[Math.floor(rand() * otherEdges.length)];
        const t = rand();
        const A = nodes[a].p;
        const B = nodes[b].p;
        p = [0, 1, 2].map((c) => A[c] + (B[c] - A[c]) * t + gauss(rand) * 0.004);
        o = origin(nodes[a]);
        birth = Math.max(nodes[a].birth, nodes[b].birth) + 0.01;
        st = [rand() < 0.15 ? 1 : 0, 0.16 + rand() * 0.08, 0.7, nodes[a].hash];
      } else {
        const cl = clusters[1 + Math.floor(rand() * (C - 1))];
        p = [cl.c[0] + gauss(rand) * 0.13, cl.c[1] + gauss(rand) * 0.13, cl.c[2] + gauss(rand) * 0.08];
        o = cl.parent >= 0 ? clusters[cl.parent].c : cl.c;
        birth = cl.birth;
        st = [rand() < 0.2 ? 1 : 0, 0.1 + rand() * 0.06, 0.7, rand()];
      }
    }
    st[3] = pack(birth, st[3]);
    born[i] = birth;
    position.set(p, i * 3);
    alt.set(o, i * 3);
    style.set(st, i * 4);
  }
  // For the counter: how many particles are born by a given `grow`.
  const sorted = Float32Array.from(born).sort();

  return {
    position,
    alt,
    style,
    joined: count,
    bornBy: (g) => {
      let lo = 0;
      let hi = sorted.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid] <= g) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    },
    edges: { position: ePos, origin: eOrigin, birth: eBirth, t: eT, rand: eRand, core: eCore, hash: eHash, hash2: eHash2, count: E },
  };
}
