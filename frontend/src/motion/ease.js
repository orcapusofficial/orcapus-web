/**
 * CSS cubic-bezier() as a GSAP ease function, so GSAP and CSS share the
 * same curves (--ease-out, --ease-soft) without pulling in CustomEase.
 */

export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Newton-Raphson, falling back to bisection.
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) return sampleY(t);
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 20; i++) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

export const easeOut = cubicBezier(0.22, 1, 0.36, 1);   // --ease-out
export const easeSoft = cubicBezier(0.16, 1, 0.3, 1);   // --ease-soft
export const easeInOut = cubicBezier(0.42, 0, 0.58, 1); // CSS ease-in-out
export const easeOutPlain = cubicBezier(0, 0, 0.58, 1); // CSS ease-out
