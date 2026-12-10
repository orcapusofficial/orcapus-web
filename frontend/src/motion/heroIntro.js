/**
 * Hero load sequence (spec section 5A). Times are in seconds.
 *
 * | Element       | Animation                              | Dur  | Ease      | Delay              |
 * | Header logo   | fade, up 7px, scale .94 → 1            | .58  | ease-soft | .06                |
 * | Nav links     | fade, up 6px                           | .48  | ease-soft | .13/.175/.22/.265  |
 * | Contact pill  | fade, up 8px, scale .985 → 1           | .52  | ease-soft | .22                |
 * | Globe         | fade, scale .94 → 1                    | 1.2  | ease-out  | .2                 |
 * | H1 line 1     | inner 110% + skewY 2° → 0, clipped     | .8   | ease-out  | .3                 |
 * | H1 line 2     | same                                   | .85  | ease-out  | .44                |
 * | Body copy     | fade, up 10px                          | .62  | ease-soft | .74                |
 * | Actions       | fade, up 8px                           | .56  | ease-soft | .96                |
 * | SynkOver card | fade, up 12px, scale .968 → 1          | .92  | ease-out  | 1.04               |
 *
 * <html class="motion-pending"> (set by an inline script in index.html) hides
 * these elements until GSAP takes over. It is removed when the card finishes,
 * or after 3.5s as a fallback.
 */

import { gsap } from './gsap';
import { easeOut, easeSoft } from './ease';
import { markHeroLoaded } from './heroLoaded';

export function playHeroIntro(root) {
  const q = (sel) => root.querySelectorAll(sel);
  const tl = gsap.timeline();

  const fadeUp = (targets, y, dur, delay, ease, extraFrom = {}, extraTo = {}) => {
    if (!targets || (targets.length === 0)) return;
    tl.fromTo(targets,
      { opacity: 0, y, ...extraFrom },
      { opacity: 1, y: 0, duration: dur, ease, ...extraTo },
      delay);
  };

  fadeUp(q('[data-load="logo"]'), 7, 0.58, 0.06, easeSoft, { scale: 0.94 }, { scale: 1 });

  q('[data-load="nav"]').forEach((el, i) => {
    fadeUp(el, 6, 0.48, 0.13 + i * 0.045, easeSoft);
  });

  fadeUp(q('[data-load="contact"]'), 8, 0.52, 0.22, easeSoft, { scale: 0.985 }, { scale: 1 });

  tl.fromTo(q('[data-load="globe"]'),
    { opacity: 0, scale: 0.94 },
    { opacity: 1, scale: 1, duration: 1.2, ease: easeOut },
    0.2);

  const lines = q('.hero-title .line-inner');
  [[0.8, 0.3], [0.85, 0.44]].forEach(([dur, delay], i) => {
    if (!lines[i]) return;
    tl.fromTo(lines[i],
      { yPercent: 110, y: 0, skewY: 2 },
      { yPercent: 0, skewY: 0, duration: dur, ease: easeOut },
      delay);
  });

  fadeUp(q('[data-load="body"]'), 10, 0.62, 0.74, easeSoft);
  fadeUp(q('[data-load="actions"]'), 8, 0.56, 0.96, easeSoft);
  fadeUp(q('[data-load="card"]'), 12, 0.92, 1.04, easeOut, { scale: 0.968 }, { scale: 1 });

  tl.call(markHeroLoaded);

  const fallback = window.setTimeout(markHeroLoaded, 3500);
  return () => {
    window.clearTimeout(fallback);
    tl.kill();
  };
}
