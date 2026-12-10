/**
 * One-shot signal: the hero load sequence has finished.
 * The hero product card waits on this before its first launch animation.
 */

let done = false;
const waiting = new Set();

export function onHeroLoaded(cb) {
  if (done) {
    cb();
    return () => {};
  }
  waiting.add(cb);
  return () => waiting.delete(cb);
}

export function markHeroLoaded() {
  if (done) return;
  done = true;
  document.documentElement.classList.remove('motion-pending');
  waiting.forEach((cb) => cb());
  waiting.clear();
}
