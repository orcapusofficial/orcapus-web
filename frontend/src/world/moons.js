/**
 * Live state shared between the World (which flies the product moons) and the
 * DOM links over them (story/ProductMoons.jsx). Plain objects, no React.
 *
 * Per moon, the DOM writes:   hover (pointer or keyboard focus), burstAt
 *                              (performance.now() of a click, or 0)
 * and the World writes:        x, y, r (on-screen centre and radius in px),
 *                              front (0..1, how near the viewer it is)
 * worldState.moonPresence says when the moons are formed and clickable.
 */
const listeners = new Set();

export const moons = [];

export function moon(i) {
  if (!moons[i]) moons[i] = { hover: false, burstAt: 0, x: 0, y: 0, r: 0, front: 1 };
  return moons[i];
}

export function onMoons(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitMoons() {
  listeners.forEach((fn) => fn(moons));
}

/** Coming back (e.g. bfcache after visiting a product): reset every moon. */
export function resetMoons() {
  moons.forEach((m) => {
    m.hover = false;
    m.burstAt = 0;
  });
}

export const BURST_MS = 600;
