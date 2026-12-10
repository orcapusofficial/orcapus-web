/**
 * Section reveals (spec section 5C): each runs once as it enters the viewport.
 *   [data-reveal="lines"]  headings: words rise out of clip masks, line by line
 *   [data-reveal="fade"]   body: fade and rise 16px
 *   [data-reveal-list]     rows ([data-reveal-item]) fade and rise, staggered 60ms
 */

import { gsap, ScrollTrigger } from './gsap';
import { easeOut, easeSoft } from './ease';

function groupByLine(words) {
  const lines = [];
  let lastTop = null;
  words.forEach((w) => {
    const top = Math.round(w.parentElement.offsetTop);
    if (top !== lastTop) {
      lines.push([]);
      lastTop = top;
    }
    lines[lines.length - 1].push(w);
  });
  return lines;
}

export function initReveals(root) {
  root.querySelectorAll('[data-reveal="lines"]').forEach((el) => {
    const words = Array.from(el.querySelectorAll('.rl-word'));
    gsap.set(words, { yPercent: 110, skewY: 2 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        groupByLine(words).forEach((line, i) => {
          gsap.to(line, { yPercent: 0, skewY: 0, duration: 0.8, ease: easeOut, delay: i * 0.09 });
        });
      },
    });
  });

  root.querySelectorAll('[data-reveal="fade"]').forEach((el) => {
    gsap.set(el, { opacity: 0, y: 16 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.62, ease: easeSoft }),
    });
  });

  root.querySelectorAll('[data-reveal-list]').forEach((list) => {
    const items = list.querySelectorAll('[data-reveal-item]');
    gsap.set(items, { opacity: 0, y: 16 });
    ScrollTrigger.create({
      trigger: list,
      start: 'top 88%',
      once: true,
      onEnter: () => gsap.to(items, { opacity: 1, y: 0, duration: 0.62, ease: easeSoft, stagger: 0.06 }),
    });
  });

  // Line positions depend on the web font; re-measure once it's ready.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
