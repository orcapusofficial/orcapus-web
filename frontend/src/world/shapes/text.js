/**
 * Draws text in a loaded webfont to an offscreen canvas and returns the centres
 * of its ink pixels (every `step` px), plus each glyph's left edge so callers
 * can tell glyphs apart. Wait for the font (document.fonts.load) first.
 */
export function sampleText(text, { font = '500 360px "General Sans"', step = 2 } = {}) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.font = font;
  const m = ctx.measureText(text);
  const pad = 24;
  const asc = Math.ceil(m.actualBoundingBoxAscent);
  const desc = Math.ceil(m.actualBoundingBoxDescent);
  canvas.width = Math.ceil(m.width) + pad * 2;
  canvas.height = asc + desc + pad * 2;
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.fillText(text, pad, pad + asc);

  const starts = [];
  for (let i = 0; i <= text.length; i++) starts.push(pad + ctx.measureText(text.slice(0, i)).width);

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pts = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 128) pts.push(x, y);
    }
  }
  return { pts, starts, step };
}
