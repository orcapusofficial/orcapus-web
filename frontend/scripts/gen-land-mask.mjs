/**
 * Generates src/data/land-mask.json for the particle Earth. Run with:
 *   npm run gen:mask
 *
 * A 1-bit equirectangular land mask: 720 × 360 cells at 0.5° each, row 0 at
 * 90°N, column 0 at 180°W, sampled at cell centres against Natural Earth 110m
 * land (world-atlas). Bits are packed MSB-first, row-major, then base64.
 * The runtime reads it in src/world/landMask.js. d3-geo / topojson are
 * build-time only and never reach the bundle.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';

const here = dirname(fileURLToPath(import.meta.url));
const topo = JSON.parse(readFileSync(resolve(here, '../node_modules/world-atlas/land-110m.json'), 'utf8'));
const land = feature(topo, topo.objects.land);

const W = 720;
const H = 360;
const RES = 0.5;
const bytes = new Uint8Array((W * H) / 8);
let landCells = 0;

for (let y = 0; y < H; y++) {
  const lat = 90 - (y + 0.5) * RES;
  for (let x = 0; x < W; x++) {
    const lon = -180 + (x + 0.5) * RES;
    if (geoContains(land, [lon, lat])) {
      const i = y * W + x;
      bytes[i >> 3] |= 0x80 >> (i & 7);
      landCells++;
    }
  }
}

const json = JSON.stringify({ width: W, height: H, res: RES, data: Buffer.from(bytes).toString('base64') });
writeFileSync(resolve(here, '../src/data/land-mask.json'), json + '\n');
console.log(`land cells: ${landCells} / ${W * H} (${((100 * landCells) / (W * H)).toFixed(1)}%)`);
console.log(`land-mask.json: ${json.length} B, gzip ${gzipSync(json, { level: 9 }).length} B`);
