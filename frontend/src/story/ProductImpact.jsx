/**
 * Our Products · Impact, the DOM side: one real link per product, placed every
 * frame on its crater (world/impactView.js, written by the World right after
 * it renders). During the reveal (worldState.impacts[k].reveal) the badge's
 * colour is the globe's own particles around the site turning the product's
 * colour (the World's shader, uImpB). This component adds the product's crisp
 * real white mark, centred on the crater and facing the camera (never
 * tilted), scaling 0.6 → 1, and the name centred under it. Live when fully in.
 *
 * Hover / focus: the coloured area brightens and breathes (impactView.hover), ↗
 * appears by the name. Click / tap / Enter: the badge expands from the mark's position into a
 * full-screen flood in transitionColor (600ms), then the page goes to the
 * product's url in the same tab. `pageshow` (Back, bfcache) clears it.
 *
 * Text never moves through `transform`: the link is placed with the
 * individual `translate` property; nothing is tilted.
 */
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { impactProducts as list } from '../data/products';
import { worldState } from '../world/worldState';
import { impactView } from '../world/impactView';

const FLOOD_MS = 600;
const BADGE_OF_CRATER = 0.55;

const ProductImpact = () => {
  const linkRefs = useRef([]);
  const floodRef = useRef(null);
  const state = useRef(list.map(() => ({ mode: '', live: false, hover: false })));
  const opening = useRef(false);
  const timer = useRef(0);

  useEffect(() => {
    const frame = () => {
      list.forEach((_, k) => {
        const el = linkRefs.current[k];
        const v = impactView.items[k];
        const st = worldState.impacts[k];
        const ps = state.current[k];
        if (!el || !v || !st || !ps) return;
        const r = st.reveal;
        const mode = r > 0.001 ? 'badge' : 'off';
        const live = !opening.current && mode === 'badge' && r > 0.9 && v.inView;

        if (mode !== ps.mode) {
          el.style.visibility = mode === 'off' ? 'hidden' : 'visible';
          ps.mode = mode;
        }
        if (live !== ps.live) {
          el.classList.toggle('is-live', live);
          el.tabIndex = live ? 0 : -1;
          ps.live = live;
          if (!live && ps.hover) {
            ps.hover = false;
            el.classList.remove('is-hover');
            if (impactView.hover === k) impactView.hover = -1;
            if (document.activeElement === el) el.blur();
          }
        }
        if (mode === 'off') return;
        // The mark and its name are centred as ONE group: horizontally on the
        // purple floor's on-screen extent, vertically on the rim ellipse's
        // centre lifted by 2% of the crater's on-screen height (an optical
        // lift: it reads as even). The group's extent comes from the
        // unscaled layout (offsets ignore the reveal's scale): the mark is
        // centred on the anchor, the name sits below it.
        if (!ps.img) {
          ps.img = el.querySelector('.impact-mark img');
          ps.name = el.querySelector('.impact-name');
        }
        const markH = ps.img ? ps.img.offsetHeight : 0;
        const nameBottom = ps.name ? ps.name.offsetTop + ps.name.offsetHeight : 0;
        const groupMid = (nameBottom - markH / 2) / 2; // the group's centre, below the anchor
        const gy = v.y - 0.02 * (v.height || 0) - groupMid;
        const gx = v.purpleX ?? v.x;
        el.style.translate = `${Math.round(gx)}px ${Math.round(gy)}px`;
        el.style.setProperty('--reveal', r.toFixed(4));
        el.style.setProperty('--scale', (0.6 + 0.4 * r).toFixed(4));
        el.style.setProperty('--size', `${Math.round(Math.max(48, v.diameter * BADGE_OF_CRATER))}px`);
      });
    };
    impactView.listeners.add(frame);

    const reset = () => {
      window.clearTimeout(timer.current);
      opening.current = false;
      const flood = floodRef.current;
      if (flood) {
        flood.style.transition = 'none';
        flood.style.opacity = '0';
        flood.style.clipPath = 'none';
      }
      linkRefs.current.forEach((el, k) => {
        if (!el) return;
        el.classList.remove('is-hover');
        state.current[k].hover = false;
        impactView.hover = -1;
        state.current[k].live = false;
        el.classList.remove('is-live');
      });
    };
    window.addEventListener('pageshow', reset);
    return () => {
      impactView.listeners.delete(frame);
      window.removeEventListener('pageshow', reset);
      window.clearTimeout(timer.current);
    };
  }, []);

  const setHover = (k, on) => {
    const el = linkRefs.current[k];
    const ps = state.current[k];
    if (!el || (on && !ps.live)) return;
    ps.hover = on;
    el.classList.toggle('is-hover', on);
    if (on) impactView.hover = k;
    else if (impactView.hover === k) impactView.hover = -1;
  };

  const open = (k, e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (opening.current || !state.current[k].live) return;
    opening.current = true;
    const p = list[k];
    const el = linkRefs.current[k];
    const box = el.querySelector('.impact-badge').getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 2;
    const flood = floodRef.current;
    flood.style.transition = 'none';
    flood.style.background = p.transitionColor || p.brandColor;
    flood.style.clipPath = `circle(${box.width / 2}px at ${cx}px ${cy}px)`;
    flood.style.opacity = '1';
    flood.getBoundingClientRect(); // commit the start state
    flood.style.transition = `clip-path ${FLOOD_MS}ms cubic-bezier(.65, 0, .35, 1)`;
    flood.style.clipPath = `circle(${far}px at ${cx}px ${cy}px)`;
    timer.current = window.setTimeout(() => {
      window.location.href = p.url;
    }, FLOOD_MS);
  };

  return (
    <>
      <div className="impact-layer">
        {list.map((p, k) => (
          <a
            key={p.id}
            ref={(el) => {
              linkRefs.current[k] = el;
            }}
            className="impact"
            href={p.url}
            aria-label={p.name}
            tabIndex={-1}
            style={{ visibility: 'hidden' }}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(k, true)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(k, false)}
            onFocus={() => setHover(k, true)}
            onBlur={() => setHover(k, false)}
            onClick={(e) => open(k, e)}
          >
            <span className="impact-badge">
              <span className="impact-mark">
                <img src={p.markAsset} alt="" draggable="false" />
              </span>
            </span>
            <span className="impact-name">
              {p.name}
              <span className="impact-arrow" aria-hidden="true">
                ↗
              </span>
            </span>
          </a>
        ))}
      </div>
      {createPortal(<div ref={floodRef} className="impact-flood" aria-hidden="true" />, document.body)}
    </>
  );
};

export default ProductImpact;
