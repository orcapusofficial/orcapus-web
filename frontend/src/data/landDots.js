/**
 * Decodes land-dots.json (see scripts/gen-land-dots.mjs) into a Float32Array
 * of [lon, lat, ...] in degrees. Runs once, at import.
 */

import packed from './land-dots.json';

function decode({ data, unit }) {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const deltas = new Int16Array(bytes.buffer);

  const out = new Float32Array(deltas.length);
  let lon = 0;
  let lat = 0;
  for (let i = 0; i < deltas.length; i += 2) {
    lon += deltas[i];
    lat += deltas[i + 1];
    out[i] = lon * unit;
    out[i + 1] = lat * unit;
  }
  return out;
}

export const landDots = decode(packed);
