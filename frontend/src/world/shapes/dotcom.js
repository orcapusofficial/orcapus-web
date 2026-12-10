/**
 * Chapter I · the dot-com era.
 *
 * dotcom  a giant glowing ".com" (dot #09B264, letters white), sampled from
 *         General Sans text. The other particles are faint ambient dust.
 * boom    the same giant ".com" (identical positions, so it holds still), plus
 *         smaller ".com" copies spread across the scene, plus a stock-chart
 *         line shaped like the NASDAQ 1995–2000 run-up and its crash.
 *
 * Arrival order follows aRand (the boom pair is mixed with a steep lag), so
 * copies pop in one by one and the chart draws left to right. The giant dot
 * holds the lowest-aRand particles: the remnant that stays after the crash
 * and starts Chapter II.
 *
 * style.w: 0 = letters / copies (shatter in the burst); 2 + u = chart
 * particle at position u along the line (0..1). Chart particles past the peak
 * (u > CHART.peakU) wait at the peak and use `alt` as their crash position.
 */
import { gauss } from './gauss';

export const DOTCOM = {
  remnant: 0.035, // matches the World's REMNANT
  dotShare: 0.05,
  giantShare: 0.42,
  chartShare: 0.12,
  copies: 18,
  width: 3.0,
};
export const CHART = { peakU: 0.8 };

const runUp = (t) => {
  const x = -2.8 + 4.0 * t;
  const climb = (Math.exp(3.1 * t) - 1) / (Math.exp(3.1) - 1);
  const wiggle = Math.sin(t * 37) * 0.6 + Math.sin(t * 91 + 1.3) * 0.4 + Math.sin(t * 13 + 0.4) * 0.5;
  return [x, -1.35 + 2.2 * climb + wiggle * (0.03 + 0.07 * t)];
};
const crash = (c) => {
  const x = 1.2 + 1.45 * c;
  const fall = (1 - Math.exp(-3.4 * c)) / (1 - Math.exp(-3.4));
  return [x, 0.85 - 1.85 * fall + 0.22 * Math.sin(c * 15) * c * (1 - c)];
};

export function buildDotcom(count, rand, aRand, dust, glyphs) {
  // Normalise the sampled ".com" to DOTCOM.width, centred, y up.
  const { pts, starts, step } = glyphs;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let k = 0; k < pts.length; k += 2) {
    minX = Math.min(minX, pts[k]);
    maxX = Math.max(maxX, pts[k]);
    minY = Math.min(minY, pts[k + 1]);
    maxY = Math.max(maxY, pts[k + 1]);
  }
  const s = DOTCOM.width / (maxX - minX);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const dotPts = [];
  const letterPts = [];
  for (let k = 0; k < pts.length; k += 2) {
    const x = (pts[k] - cx) * s;
    const y = -(pts[k + 1] - cy) * s;
    (pts[k] < starts[1] ? dotPts : letterPts).push(x, y);
  }
  const jit = step * s;
  let dcx = 0;
  let dcy = 0;
  for (let k = 0; k < dotPts.length; k += 2) {
    dcx += dotPts[k];
    dcy += dotPts[k + 1];
  }
  const dotCenter = [dcx / (dotPts.length / 2), dcy / (dotPts.length / 2), 0];
  const halfH = ((maxY - minY) * s) / 2;
  const dotFrac = dotPts.length / (dotPts.length + letterPts.length);

  const samplePt = (arr) => {
    const j = Math.floor(rand() * (arr.length / 2)) * 2;
    return [arr[j] + (rand() - 0.5) * jit, arr[j + 1] + (rand() - 0.5) * jit];
  };

  const dotcom = { position: new Float32Array(count * 3), style: new Float32Array(count * 4) };
  const boom = {
    position: new Float32Array(count * 3),
    alt: new Float32Array(count * 3),
    style: new Float32Array(count * 4),
  };
  const set = (shape, i, p, st, alt) => {
    shape.position.set(p, i * 3);
    shape.style.set(st, i * 4);
    if (shape.alt) shape.alt.set(alt || p, i * 3);
  };

  // Who goes where.
  const giantP = (DOTCOM.giantShare - DOTCOM.dotShare) / (1 - DOTCOM.dotShare);
  const chartP = DOTCOM.chartShare / (1 - DOTCOM.giantShare);
  const chart = [];
  const copy = [];
  let giant = 0;
  for (let i = 0; i < count; i++) {
    if (aRand[i] < DOTCOM.dotShare) {
      const [x, y] = samplePt(dotPts);
      const st = [1, 0.9, 1, 0];
      set(dotcom, i, [x, y, 0], st);
      set(boom, i, [x, y, 0], st);
      giant++;
    } else if (rand() < giantP) {
      const [x, y] = samplePt(letterPts);
      const st = [rand() < 0.04 ? 1 : 0, 0.62 + rand() * 0.12, 0.95, 0];
      const z = gauss(rand) * 0.01;
      set(dotcom, i, [x, y, z], st);
      set(boom, i, [x, y, z], st);
      giant++;
    } else {
      // Not in the giant: ambient dust while the giant forms.
      set(dotcom, i, [dust.position[i * 3] * 0.85, dust.position[i * 3 + 1] * 0.85, dust.position[i * 3 + 2]], [0, 0.06, 0.7, 0]);
      (rand() < chartP ? chart : copy).push(i);
    }
  }

  // Chart line, in aRand order so it draws left to right.
  chart.sort((a, b) => aRand[a] - aRand[b]);
  chart.forEach((i, rank) => {
    const u = rank / Math.max(1, chart.length - 1);
    const t = Math.min(u, CHART.peakU) / CHART.peakU;
    const [x, y] = runUp(t);
    const pos = [x, y + gauss(rand) * 0.008, 0.05];
    let alt = pos;
    if (u > CHART.peakU) {
      const [cxr, cyr] = crash((u - CHART.peakU) / (1 - CHART.peakU));
      alt = [cxr, cyr + gauss(rand) * 0.008, 0.05];
    }
    set(boom, i, pos, [0.55, 0.8, 0.9, 2 + Math.min(u, 0.999)], alt);
  });

  // Copies, in aRand order so they appear one by one.
  const centres = [];
  let guard = 0;
  while (centres.length < DOTCOM.copies && guard++ < 5000) {
    const c = [(rand() * 2 - 1) * 2.7, -1.55 + rand() * 2.9, (rand() - 0.5) * 0.8, 0.09 + rand() * 0.15];
    if (Math.abs(c[0]) < DOTCOM.width / 2 + 0.15 && Math.abs(c[1]) < halfH + 0.25) continue;
    if (centres.some((d) => Math.hypot(d[0] - c[0], d[1] - c[1]) < 0.5)) continue;
    centres.push(c);
  }
  copy.sort((a, b) => aRand[a] - aRand[b]);
  const per = Math.ceil(copy.length / centres.length);
  copy.forEach((i, rank) => {
    const c = centres[Math.min(centres.length - 1, Math.floor(rank / per))];
    const isDot = rand() < dotFrac;
    const [x, y] = samplePt(isDot ? dotPts : letterPts);
    set(boom, i, [c[0] + x * c[3], c[1] + y * c[3], c[2]], [isDot ? 1 : 0, 0.5 + rand() * 0.15, 0.8, 0]);
  });

  return {
    dotcom: { ...dotcom, joined: giant },
    boom: { ...boom, joined: count },
    dotCenter,
  };
}
