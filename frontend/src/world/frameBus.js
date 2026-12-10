/**
 * Per-frame values from the World's render loop (particle counter) for the
 * HUD, without React re-renders.
 */
const listeners = new Set();

export function onFrame(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitFrame(joined, total) {
  listeners.forEach((fn) => fn(joined, total));
}
