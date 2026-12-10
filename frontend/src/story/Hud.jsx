/**
 * Hud
 * Thin monospace readouts pinned to the viewport corners:
 *   top-left     coordinates (Chennai)
 *   bottom-left  the active chapter plate, with a green dot
 *   bottom-right live particle counter
 * Updated from the World's render loop (no React re-renders per frame).
 */

import React, { useEffect, useRef } from 'react';
import { onFrame } from '../world/frameBus';
import { worldState } from '../world/worldState';

const pad = (n) => n.toString().padStart(6, '0').replace(/(\d{3})(\d{3})$/, '$1,$2');

const Hud = ({ plates }) => {
  const plateRef = useRef(null);
  const countRef = useRef(null);

  useEffect(() => {
    let plate = -1;
    let shown = -1;
    return onFrame((joined) => {
      if (worldState.plate !== plate) {
        plate = worldState.plate;
        if (plateRef.current) plateRef.current.textContent = plates[plate] ?? '';
      }
      if (joined !== shown && countRef.current) {
        shown = joined;
        countRef.current.textContent = pad(joined);
      }
    });
  }, [plates]);

  return (
    <div className="hud" aria-hidden="true">
      <div className="hud-item hud-coords readout">13.0827° N · 80.2707° E</div>
      <div className="hud-item hud-plate readout">
        <span className="hud-dot" />
        <span ref={plateRef}>{plates[0]}</span>
      </div>
      <div className="hud-item hud-count readout">
        Particles <span ref={countRef} className="hud-count-num">000,000</span>
      </div>
    </div>
  );
};

export default Hud;
