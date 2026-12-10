/**
 * Samples an image's opaque pixels (alpha > threshold) on an offscreen canvas:
 * [x, y] pairs, centred on the image's ink and normalised so the ink is
 * 1 unit tall (x right, y up). Used for product marks: the particle mark is
 * the real asset, never redrawn.
 */
export async function sampleImage(src, { height = 260, threshold = 128 } = {}) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const h = height;
  const w = Math.round((img.naturalWidth / img.naturalHeight) * h);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const pts = [];
  let x0 = w;
  let x1 = 0;
  let y0 = h;
  let y1 = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > threshold) {
        pts.push(x, y);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
  }
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const s = 1 / Math.max(1, y1 - y0);
  const out = new Float32Array(pts.length);
  for (let k = 0; k < pts.length; k += 2) {
    out[k] = (pts[k] - cx) * s;
    out[k + 1] = -(pts[k + 1] - cy) * s;
  }
  return { pts: out, pixel: s, aspect: (x1 - x0) / Math.max(1, y1 - y0) };
}
