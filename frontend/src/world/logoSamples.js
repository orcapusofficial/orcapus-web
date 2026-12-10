/**
 * Reads logo.png's pixels inside LOGO.crop (at half resolution) and sorts the
 * ink into: the green crescent, the white O ring (the leftmost white shape,
 * up to the first empty column) and the white letters "rcapus".
 * Each sample is [u, v, brightness], u/v normalised to the crop box.
 */
import { LOGO } from './logoSpec';

export async function loadLogoSamples() {
  const img = new Image();
  img.src = LOGO.src;
  await img.decode();
  const [x0, y0] = LOGO.crop;
  const w = Math.round(LOGO.cropW / 2);
  const h = Math.round(LOGO.cropH / 2);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, x0, y0, LOGO.cropW, LOGO.cropH, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const isGreen = (r, g, b) => g > r + 12 && g >= b;
  const colWhite = new Uint32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 60 && !isGreen(data[i], data[i + 1], data[i + 2])) colWhite[x]++;
    }
  }
  let xs = 0;
  while (xs < w && colWhite[xs] === 0) xs++;
  let oRight = xs;
  while (oRight < w && colWhite[oRight] > 0) oRight++;

  const cres = [];
  const ring = [];
  const letters = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = data[i + 3];
      if (a < 40) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const u = (x + 0.5) / w;
      const v = (y + 0.5) / h;
      if (isGreen(r, g, b)) cres.push(u, v, Math.min(1, (g / 178) * (a / 255)));
      else (x < oRight ? ring : letters).push(u, v, (a / 255) * (r / 255));
    }
  }

  // O centre (mean of the ring) and the crescent's radius, in u units.
  let uc = 0;
  let vc = 0;
  for (let k = 0; k < ring.length; k += 3) {
    uc += ring[k];
    vc += ring[k + 1];
  }
  uc /= ring.length / 3;
  vc /= ring.length / 3;
  const aspect = LOGO.cropH / LOGO.cropW;
  let rc = 0;
  for (let k = 0; k < cres.length; k += 3) rc += Math.hypot(cres[k] - uc, (cres[k + 1] - vc) * aspect);
  rc /= cres.length / 3;

  return { cres, ring, letters, center: [uc, vc], rCres: rc, aspect, pixel: 1 / w };
}
