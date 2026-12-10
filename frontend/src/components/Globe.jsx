/**
 * Globe
 * Rotating dot-matrix Earth on canvas 2D (no three.js). Hand-rolled
 * orthographic projection, front-facing dots only, green rim light on the
 * left limb, white hairline outline.
 *
 * Imperative API (for the scroll timeline):
 *   ref.current.set({ progress, nightAmount, ringAmount })
 *     nightAmount 0..1  dots dim to 0 in a sweep from right to left
 *     ringAmount  0..1  outline thickens toward the logo O ring
 *     progress    0..1  free for the timeline to use
 */

import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { landDots } from '../data/landDots';

const ACCENT = [9, 178, 100];
const TILT = (18 * Math.PI) / 180;
const PERIOD_MS = 60000; // one revolution per minute
const BUCKETS = 12; // alpha levels; one fill() per level per frame
const RADIUS_FRAC = 0.88; // globe radius vs half the canvas (room for the rim light)

// Precompute trig for every dot once.
function prepare(stride) {
  const n = Math.floor(landDots.length / 2 / stride);
  const cosLat = new Float32Array(n);
  const sinLat = new Float32Array(n);
  const cosLon = new Float32Array(n);
  const sinLon = new Float32Array(n);
  for (let i = 0, j = 0; j < n; i += 2 * stride, j++) {
    const lon = (landDots[i] * Math.PI) / 180;
    const lat = (landDots[i + 1] * Math.PI) / 180;
    cosLat[j] = Math.cos(lat);
    sinLat[j] = Math.sin(lat);
    cosLon[j] = Math.cos(lon);
    sinLon[j] = Math.sin(lon);
  }
  return { n, cosLat, sinLat, cosLon, sinLon };
}

const rgba = (a) => `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${a})`;

const Globe = forwardRef(function Globe({ className = '' }, ref) {
  const canvasRef = useRef(null);
  const state = useRef({ progress: 0, nightAmount: 0, ringAmount: 0 });
  const dirty = useRef(true); // static layer needs a redraw

  useImperativeHandle(ref, () => ({
    set(next) {
      if ('ringAmount' in next && next.ringAmount !== state.current.ringAmount) dirty.current = true;
      Object.assign(state.current, next);
    },
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const staticLayer = document.createElement('canvas');
    const sctx = staticLayer.getContext('2d');

    let size = 0;
    let dpr = 1;
    let dots = null;
    let stride = 0;
    let raf = 0;
    let visible = true;
    let pageVisible = !document.hidden;
    const start = performance.now();

    // Scratch buffers for one frame, reused.
    let sx = new Float32Array(0);
    let sy = new Float32Array(0);
    let bucket = new Uint8Array(0);

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = Math.max(1, Math.round(rect.width * dpr));
      canvas.width = size;
      canvas.height = size;
      staticLayer.width = size;
      staticLayer.height = size;

      // Halve dot density on small screens.
      const nextStride = window.innerWidth < 620 ? 2 : 1;
      if (nextStride !== stride) {
        stride = nextStride;
        dots = prepare(stride);
        sx = new Float32Array(dots.n);
        sy = new Float32Array(dots.n);
        bucket = new Uint8Array(dots.n);
      }
      dirty.current = true;
    }

    // Outline + rim light. They don't rotate, so they're drawn only when the
    // size or ringAmount changes.
    function drawStatic() {
      const c = size / 2;
      const R = c * RADIUS_FRAC;
      const ring = state.current.ringAmount;
      sctx.clearRect(0, 0, size, size);

      // Soft rim light: a radial band hugging the limb, masked to the left.
      sctx.save();
      const glow = sctx.createRadialGradient(c, c, R * 0.86, c, c, R * 1.12);
      glow.addColorStop(0, rgba(0));
      glow.addColorStop(0.42, rgba(0.16));
      glow.addColorStop(0.56, rgba(0.1));
      glow.addColorStop(1, rgba(0));
      sctx.fillStyle = glow;
      sctx.fillRect(0, 0, size, size);
      sctx.globalCompositeOperation = 'destination-in';
      const side = sctx.createLinearGradient(c - R, 0, c + R * 0.55, 0);
      side.addColorStop(0, 'rgba(0,0,0,1)');
      side.addColorStop(0.45, 'rgba(0,0,0,.55)');
      side.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = side;
      sctx.fillRect(0, 0, size, size);
      sctx.restore();

      // Crisp lit edge: a green arc on the left limb that fades out toward
      // the top-right and bottom-right, like the logo's crescent.
      const edge = sctx.createLinearGradient(c - R, 0, c + R * 0.75, 0);
      edge.addColorStop(0, rgba(0.95));
      edge.addColorStop(0.5, rgba(0.45));
      edge.addColorStop(1, rgba(0));
      sctx.strokeStyle = edge;
      sctx.lineWidth = Math.max(1.5 * dpr, R * 0.012);
      sctx.beginPath();
      sctx.arc(c, c, R, -Math.PI * 0.3, Math.PI * 0.3, true);
      sctx.stroke();

      // Outline: white hairline that thickens into the O ring as ringAmount → 1.
      const ringW = (1 - ring) * dpr + ring * R * 0.4;
      sctx.strokeStyle = `rgba(255,255,255,${0.18 + 0.82 * ring})`;
      sctx.lineWidth = ringW;
      sctx.beginPath();
      sctx.arc(c, c, R - ringW / 2, 0, Math.PI * 2);
      sctx.stroke();

      dirty.current = false;
    }

    function frame(now) {
      raf = 0;
      if (!visible || !pageVisible) return;
      if (dirty.current) drawStatic();

      const c = size / 2;
      const R = c * RADIUS_FRAC;
      const dotR = Math.max(0.9 * dpr, R * (stride === 2 ? 0.0085 : 0.0062));
      const rot = (((now - start) % PERIOD_MS) / PERIOD_MS) * Math.PI * 2;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);
      // Night sweep threshold, moving right → left across the disc.
      const th = 1.3 - state.current.nightAmount * 1.6;
      const { n, cosLat, sinLat, cosLon, sinLon } = dots;

      ctx.clearRect(0, 0, size, size);

      let count = 0;
      for (let i = 0; i < n; i++) {
        // lon + rot via angle addition
        const sl = sinLon[i] * cr + cosLon[i] * sr;
        const cl = cosLon[i] * cr - sinLon[i] * sr;
        const x = cosLat[i] * sl;
        const y0 = sinLat[i];
        const z0 = cosLat[i] * cl;
        // axial tilt toward the viewer
        const y = y0 * ct - z0 * st;
        const z = y0 * st + z0 * ct;
        if (z <= 0.02) continue;

        // Facing falloff, brighter on the lit (left) side.
        let a = Math.pow(z, 0.7) * (0.72 + 0.28 * -x);
        const u = (x + 1) / 2;
        const night = Math.min(1, Math.max(0, (th - u) / 0.3));
        a *= night;
        if (a < 0.03) continue;

        sx[count] = c + R * x;
        sy[count] = c - R * y;
        bucket[count] = Math.min(BUCKETS - 1, Math.floor(a * BUCKETS));
        count++;
      }

      ctx.fillStyle = rgba(1);
      for (let b = 0; b < BUCKETS; b++) {
        ctx.globalAlpha = (b + 0.5) / BUCKETS;
        ctx.beginPath();
        for (let k = 0; k < count; k++) {
          if (bucket[k] !== b) continue;
          ctx.moveTo(sx[k] + dotR, sy[k]);
          ctx.arc(sx[k], sy[k], dotR, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(staticLayer, 0, 0);

      raf = requestAnimationFrame(frame);
    }

    function kick() {
      if (!raf && visible && pageVisible) raf = requestAnimationFrame(frame);
    }

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      kick();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(canvas);

    const onVisibility = () => {
      pageVisible = !document.hidden;
      kick();
    };
    document.addEventListener('visibilitychange', onVisibility);

    kick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className={`globe-canvas ${className}`.trim()} aria-hidden="true" />;
});

export default Globe;
