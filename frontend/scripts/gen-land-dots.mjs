/**
 * Generates src/data/land-dots.json for the globe. Run with:
 *   node scripts/gen-land-dots.mjs
 *
 * Samples an (approximately) equal-area lat/lon grid at ~1.5° spacing, keeps
 * the points that fall on land (Natural Earth 110m via world-atlas), and
 * quantises lon/lat to integers in 0.5° steps.
 *
 * Encoding: points are stored row by row (one row per latitude). Each value is
 * the integer delta from the previous value (lon2, lat2 interleaved, where
 * lon2 = lon * 2 and lat2 = lat * 2), packed as Int16 little-endian and then
 * base64-encoded. The runtime decodes it in src/data/landDots.js.
 * d3-geo / topojson are build-time only and never reach the bundle.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';

const here = dirname(fileURLToPath(import.meta.url));
const topoPath = resolve(here, '../node_modules/world-atlas/land-110m.json');
const outPath = resolve(here, '../src/data/land-dots.json');

const STEP = 1.5; // degrees between rows; also the target great-circle spacing
const q = (deg) => Math.round(deg * 2); // to 0.5° integer units

const topo = JSON.parse(readFileSync(topoPath, 'utf8'));
const land = feature(topo, topo.objects.land);

const points = []; // [lon2, lat2, ...] in 0.5° units
let row = 0;
for (let lat = -90 + STEP; lat < 90; lat += STEP, row++) {
  const cos = Math.cos((lat * Math.PI) / 180);
  // Widen the longitude step toward the poles so dot density stays even,
  // rounded to the 0.5° grid. Alternate rows are offset by half a step.
  const lonStep = Math.max(0.5, Math.round((STEP / cos) * 2) / 2);
  const offset = row % 2 ? Math.round(lonStep) / 2 : 0;
  for (let lon = -180 + offset; lon < 180; lon += lonStep) {
    if (geoContains(land, [lon, lat])) points.push(q(lon), q(lat));
  }
}

// Delta-encode then pack as Int16 LE.
const deltas = new Int16Array(points.length);
let prevLon = 0;
let prevLat = 0;
for (let i = 0; i < points.length; i += 2) {
  deltas[i] = points[i] - prevLon;
  deltas[i + 1] = points[i + 1] - prevLat;
  prevLon = points[i];
  prevLat = points[i + 1];
}
const b64 = Buffer.from(deltas.buffer).toString('base64');
const json = JSON.stringify({ unit: 0.5, encoding: 'int16le-delta-base64', count: points.length / 2, data: b64 });
writeFileSync(outPath, json + '\n');

// Report alternatives so the choice is visible.
const gz = (s) => gzipSync(s, { level: 9 }).length;
const plain = JSON.stringify(points);
const rawB64 = Buffer.from(Int16Array.from(points).buffer).toString('base64');
console.log(`points: ${points.length / 2}`);
console.log(`chosen  int16 delta base64: ${json.length} B, gzip ${gz(json)} B`);
console.log(`compare int array JSON:     ${plain.length} B, gzip ${gz(plain)} B`);
console.log(`compare int16 base64:       ${rawB64.length} B, gzip ${gz(rawB64)} B`);
