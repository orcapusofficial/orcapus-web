/**
 * ProductOrbit
 * Chapter VI: the product system, a crisp DOM/SVG layer above the canvas.
 *
 *   centre    the Orcapus O (white ring + green crescent), cut from logo.png
 *             (public/brand/orcapus-o.png; never redrawn)
 *   rings     3 thin concentric orbits, ellipses seen at about 60°
 *   products  each product from data/products.js on the next free ring: an
 *             app icon (brand colour, real mark centred) with its name below,
 *             joined to the O by a filament with dashes flowing outward.
 *             It orbits slowly (~40s a revolution); depth = scale + opacity.
 *
 *   hover / focus   the orbit pauses, the icon lifts, its ring and filament
 *                   take the product's colour, ↗ appears beside the name
 *   click / Enter   the icon expands into a full-screen flood in the
 *                   product's transitionColor (FLOOD_MS), then opens its url
 *   pageshow        (incl. back from the product, bfcache) resets everything
 *
 * Entry and exit are scrubbed: the master timeline tweens worldState
 * prodRings / prodO / prodArrive / prodConnect, and this layer draws from
 * them every frame, so it reverses exactly when scrolling up.
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from '../motion/gsap';
import { products } from '../data/products';
import { worldState } from '../world/worldState';

const RINGS = [1, 1.36, 1.72]; // radii as multiples of the first ring
const TILT = 0.5; // ry / rx: a circle seen at 60° (cos 60°)
const PERIOD = 40; // seconds per revolution
const FLOOD_MS = 600;
const list = products.slice(0, RINGS.length);

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);

function layoutFor(w, h) {
  const phone = w < 768;
  const r1 = phone ? Math.min(w * 0.28, h * 0.2) : Math.min(260, w * 0.2, h * 0.3);
  return {
    phone,
    cx: w / 2,
    cy: h * (phone ? 0.5 : 0.54),
    r1,
    icon: phone ? 72 : 96,
    o: r1 * (phone ? 0.95 : 0.9), // the O image's size (the crescent fills ~96% of it)
  };
}

const ProductOrbit = () => {
  const rootRef = useRef(null);
  const ringRefs = useRef([]);
  const baseRefs = useRef([]);
  const flowRefs = useRef([]);
  const appRefs = useRef([]);
  const oRef = useRef(null);
  const floodRef = useRef(null);
  const state = useRef(list.map((_, i) => ({ angle: 0.5 + i * 2.2, hover: 0, hovered: false, opening: false })));
  const timer = useRef(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    let L = layoutFor(window.innerWidth, window.innerHeight);
    const onResize = () => {
      L = layoutFor(window.innerWidth, window.innerHeight);
      setTick((t) => t + 1);
    };
    window.addEventListener('resize', onResize);

    let shown = null;
    let last = performance.now();
    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const S = worldState;
      const on = S.prodRings > 0.001;
      if (on !== shown) {
        shown = on;
        rootRef.current.style.visibility = on ? 'visible' : 'hidden';
      }
      if (!on) return;

      // Rings draw on, one after another.
      ringRefs.current.forEach((el, i) => {
        if (!el) return;
        const rx = L.r1 * RINGS[i];
        el.setAttribute('cx', L.cx);
        el.setAttribute('cy', L.cy);
        el.setAttribute('rx', rx);
        el.setAttribute('ry', rx * TILT);
        el.style.strokeDashoffset = String(1 - smooth(clamp01((S.prodRings - i * 0.15) / 0.7)));
      });

      // The O.
      const o = oRef.current;
      o.style.width = `${L.o}px`;
      o.style.height = `${L.o}px`;
      o.style.left = `${L.cx - L.o / 2}px`;
      o.style.top = `${L.cy - L.o / 2}px`;
      o.style.opacity = String(S.prodO);

      // Products.
      list.forEach((p, i) => {
        const st = state.current[i];
        const a = appRefs.current[i];
        if (!a) return;
        st.hover += ((st.hovered || st.opening ? 1 : 0) - st.hover) * Math.min(1, dt * 9);
        st.angle += dt * ((Math.PI * 2) / PERIOD) * (st.hover > 0.98 ? 0 : 1 - st.hover); // paused while hovered
        const arrive = smooth(clamp01(S.prodArrive));
        // Arriving: the icon travels the last stretch of its ring into place.
        const ang = st.angle - (1 - arrive) * 1.3;
        const rx = L.r1 * RINGS[i];
        const x = L.cx + Math.cos(ang) * rx;
        const y = L.cy + Math.sin(ang) * rx * TILT;
        const depth = (Math.sin(ang) + 1) / 2; // 1 = nearest (bottom of the ellipse)
        const scale = (0.72 + 0.28 * depth) * (1 + 0.12 * st.hover);
        const alpha = arrive * (0.5 + 0.5 * depth + 0.5 * (1 - depth) * st.hover);
        a.style.transform = `translate3d(${x - L.icon / 2}px, ${y - L.icon / 2}px, 0) scale(${scale})`;
        a.style.opacity = String(Math.min(1, alpha));
        a.style.zIndex = depth >= 0.5 ? '3' : '1'; // behind the O at the back of the orbit
        const live = S.prodArrive > 0.9 && S.prodConnect > 0.5;
        a.style.visibility = arrive > 0.02 ? 'visible' : 'hidden';
        a.style.pointerEvents = live ? 'auto' : 'none';
        a.tabIndex = live ? 0 : -1;
        a.classList.toggle('is-hover', st.hover > 0.5);
        ringRefs.current[i]?.classList.toggle('is-hover', st.hover > 0.5);

        // Filament: from the O's ring edge toward the icon, slightly arced,
        // drawn out by prodConnect (a partial quadratic Bézier).
        const dx = x - L.cx;
        const dy = y - L.cy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const sx = L.cx + ux * L.o * 0.3;
        const sy = L.cy + uy * L.o * 0.3;
        const ex = x - ux * L.icon * 0.42 * scale;
        const ey = y - uy * L.icon * 0.42 * scale;
        const cx = (sx + ex) / 2 - uy * len * 0.12;
        const cy = (sy + ey) / 2 + ux * len * 0.12;
        const c = smooth(clamp01(S.prodConnect));
        const qx = sx + (cx - sx) * c;
        const qy = sy + (cy - sy) * c;
        const bx = (1 - c) * (1 - c) * sx + 2 * (1 - c) * c * cx + c * c * ex;
        const by = (1 - c) * (1 - c) * sy + 2 * (1 - c) * c * cy + c * c * ey;
        const d = c > 0.001 ? `M${sx.toFixed(1)},${sy.toFixed(1)} Q${qx.toFixed(1)},${qy.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}` : '';
        const base = baseRefs.current[i];
        const flow = flowRefs.current[i];
        if (base) {
          base.setAttribute('d', d);
          base.style.opacity = String(arrive * (0.55 + 0.45 * depth));
          base.classList.toggle('is-hover', st.hover > 0.5);
        }
        if (flow) {
          flow.setAttribute('d', d);
          flow.style.opacity = String(arrive * c * (0.55 + 0.45 * depth));
          flow.classList.toggle('is-hover', st.hover > 0.5);
        }
      });
    };
    gsap.ticker.add(frame);

    // Back from the product (bfcache too): clear the flood, reset the icons.
    const onShow = () => {
      window.clearTimeout(timer.current);
      state.current.forEach((st) => {
        st.opening = false;
        st.hovered = false;
      });
      const f = floodRef.current;
      if (f) {
        f.style.transition = 'none';
        f.style.opacity = '0';
      }
    };
    window.addEventListener('pageshow', onShow);

    return () => {
      gsap.ticker.remove(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pageshow', onShow);
      window.clearTimeout(timer.current);
    };
  }, []);

  const setHover = (i, on) => {
    state.current[i].hovered = on;
  };

  const open = (e, i, p) => {
    // Modified clicks (new tab / window) behave normally.
    if (e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const st = state.current[i];
    if (st.opening) return;
    st.opening = true;
    // The flood starts as the icon itself (its rect, its corner radius) and
    // expands to the full screen.
    const icon = appRefs.current[i].querySelector('.orbit-icon').getBoundingClientRect();
    const f = floodRef.current;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const r = icon.width * 0.22;
    f.style.transition = 'none';
    f.style.background = p.transitionColor || p.brandColor;
    f.style.clipPath = `inset(${icon.top}px ${w - icon.right}px ${h - icon.bottom}px ${icon.left}px round ${r}px)`;
    f.style.opacity = '1';
    void f.offsetWidth; // commit the start state before transitioning
    f.style.transition = `clip-path ${FLOOD_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`;
    f.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
    timer.current = window.setTimeout(() => {
      window.location.href = p.url;
    }, FLOOD_MS);
  };

  return (
    <div ref={rootRef} className="orbit" style={{ visibility: 'hidden' }}>
      <svg className="orbit-svg" aria-hidden="true">
        {RINGS.map((_, i) => (
          <ellipse
            key={i}
            ref={(el) => (ringRefs.current[i] = el)}
            className="orbit-ring"
            pathLength="1"
            style={list[i] ? { '--brand': list[i].brandColor } : undefined}
          />
        ))}
        {list.map((p, i) => (
          <g key={p.id} style={{ '--brand': p.brandColor }}>
            <path ref={(el) => (baseRefs.current[i] = el)} className="orbit-filament" />
            <path ref={(el) => (flowRefs.current[i] = el)} className="orbit-flow" />
          </g>
        ))}
      </svg>

      <img ref={oRef} className="orbit-o" src="/brand/orcapus-o.png" alt="" aria-hidden="true" />

      {list.map((p, i) => (
        <a
          key={p.id}
          ref={(el) => (appRefs.current[i] = el)}
          href={p.url}
          aria-label={p.name}
          className="orbit-app"
          style={{ '--brand': p.brandColor, '--icon': `${layoutFor(window.innerWidth, window.innerHeight).icon}px` }}
          tabIndex={-1}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i, true)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(i, false)}
          onFocus={() => setHover(i, true)}
          onBlur={() => setHover(i, false)}
          onClick={(e) => open(e, i, p)}
        >
          <span className="orbit-icon">
            <img src={p.logo.mark.src} alt="" />
          </span>
          <span className="orbit-label">
            {p.name}
            <span className="orbit-arrow" aria-hidden="true">
              ↗
            </span>
          </span>
        </a>
      ))}

      {/* On body, so it covers the header too. */}
      {createPortal(<div ref={floodRef} className="orbit-flood" aria-hidden="true" />, document.body)}
    </div>
  );
};

export default ProductOrbit;
