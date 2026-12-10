/**
 * ProductMoons
 * Chapter VI: a real link over each product moon, following its on-screen
 * position every frame (the World reports it through world/moons.js), with a
 * readout beside it: PRODUCT 0n · NAME · <readout>.
 *
 *   hover (mouse) or keyboard focus   the orbit pauses, the mark comes forward
 *                                     and grows, a light sweeps across it
 *   click / tap / Enter               the mark bursts toward the camera and the
 *                                     screen floods with the brand colour
 *                                     (BURST_MS), then the product opens in
 *                                     the same tab
 *   pageshow (incl. bfcache restore)  everything resets, so coming back never
 *                                     shows a flooded screen
 *
 * Products come from src/data/products.js: a second product is a second moon.
 */

import React, { useEffect, useRef, useState } from 'react';
import { products } from '../data/products';
import { worldState } from '../world/worldState';
import { moon, onMoons, resetMoons, BURST_MS } from '../world/moons';
import { ORBIT } from '../world/shapes/orbit';

const list = products.slice(0, ORBIT.maxMoons);
const pad2 = (n) => String(n).padStart(2, '0');

const ProductMoons = () => {
  const linkRefs = useRef([]);
  const readoutRefs = useRef([]);
  const timer = useRef(0);
  const [flood, setFlood] = useState(null); // brand colour while flooding

  // Follow the moons.
  useEffect(() => {
    let shown = null;
    return onMoons((moons) => {
      const on = worldState.moonPresence > 0.5;
      if (on !== shown) {
        shown = on;
        linkRefs.current.forEach((el) => el && (el.style.visibility = on ? 'visible' : 'hidden'));
      }
      readoutRefs.current.forEach((el, i) => {
        if (el) el.style.opacity = String(Math.min(1, worldState.moonPresence) * (0.45 + 0.55 * (moons[i]?.front ?? 1)));
      });
      if (!on) return;
      moons.forEach((m, i) => {
        const a = linkRefs.current[i];
        const r = readoutRefs.current[i];
        const size = Math.max(44, m.r * 2);
        if (a) {
          a.style.width = `${size}px`;
          a.style.height = `${size}px`;
          a.style.transform = `translate3d(${m.x - size / 2}px, ${m.y - size / 2}px, 0)`;
        }
        if (r) {
          // Centred under the mark (clear of the O), always on screen.
          const w = r.offsetWidth;
          const vw = window.innerWidth;
          const left = Math.max(8, Math.min(vw - w - 8, m.x - w / 2));
          r.style.transform = `translate3d(${left}px, ${m.y + m.r + 12}px, 0)`;
        }
      });
    });
  }, []);

  // Coming back from the product site (bfcache too): clear the flood, reset the moons.
  useEffect(() => {
    const onShow = () => {
      window.clearTimeout(timer.current);
      resetMoons();
      setFlood(null);
    };
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pageshow', onShow);
      window.clearTimeout(timer.current);
    };
  }, []);

  const setHover = (i, on) => {
    moon(i).hover = on;
  };

  const open = (e, i, p) => {
    // Let modified clicks (new tab / window) behave normally.
    if (e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const m = moon(i);
    if (m.burstAt) return;
    m.hover = true;
    m.burstAt = performance.now();
    setFlood(p.brandColor);
    timer.current = window.setTimeout(() => {
      window.location.href = p.url;
    }, BURST_MS);
  };

  return (
    <div className="moons" aria-label="Products">
      {list.map((p, i) => (
        <React.Fragment key={p.id}>
          <a
            ref={(el) => (linkRefs.current[i] = el)}
            href={p.url}
            aria-label={p.name}
            className="moon-link"
            style={{ visibility: 'hidden' }}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i, true)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(i, false)}
            onFocus={() => setHover(i, true)}
            onBlur={() => setHover(i, false)}
            onClick={(e) => open(e, i, p)}
          />
          <p ref={(el) => (readoutRefs.current[i] = el)} className="moon-readout readout" aria-hidden="true" style={{ opacity: 0 }}>
            {`Product ${pad2(i + 1)} · ${p.name} · ${p.readout}`}
            <span className="moon-tap">Tap to open</span>
          </p>
        </React.Fragment>
      ))}
      <div
        className={`moon-flood${flood ? ' is-on' : ''}`}
        style={{ background: flood || 'transparent', transitionDuration: flood ? `${BURST_MS}ms` : '0ms' }}
        aria-hidden="true"
      />
    </div>
  );
};

export default ProductMoons;
