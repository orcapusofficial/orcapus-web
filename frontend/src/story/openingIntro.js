/**
 * Opening load sequence (time-based, not scroll).
 * Dust gathers into the Earth over 2.4s (cubic-bezier(.22,1,.36,1), with
 * per-particle stagger in the shader); the header settles in; the headline
 * rises line by line; then the subline, the pill, and last the HUD readouts.
 * <html class="motion-pending"> hides these until GSAP takes over.
 */

import { gsap } from '../motion/gsap';
import { cubicBezier, easeOut, easeSoft } from '../motion/ease';
import { worldState } from '../world/worldState';

const gatherEase = cubicBezier(0.22, 1, 0.36, 1);

export function playOpeningIntro(root) {
  const q = (sel) => root.querySelectorAll(sel);
  const tl = gsap.timeline();

  tl.fromTo(worldState, { gather: 0 }, { gather: 1, duration: 2.4, ease: gatherEase }, 0);

  tl.fromTo(q('[data-load="logo"]'), { opacity: 0, y: 7, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.58, ease: easeSoft }, 0.06);
  q('[data-load="nav"]').forEach((el, i) => {
    tl.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.48, ease: easeSoft }, 0.13 + i * 0.045);
  });
  tl.fromTo(q('[data-load="contact"]'), { opacity: 0, y: 8, scale: 0.985 }, { opacity: 1, y: 0, scale: 1, duration: 0.52, ease: easeSoft }, 0.22);

  const lines = q('.opening-title .ln-inner');
  lines.forEach((el, i) => {
    tl.fromTo(el, { yPercent: 110, y: 0, skewY: 2 }, { yPercent: 0, y: 0, skewY: 0, duration: 0.9, ease: easeOut }, 0.8 + i * 0.15);
  });
  tl.fromTo(q('.opening-sub'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.62, ease: easeSoft }, 1.35);
  tl.fromTo(q('.opening-actions'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.56, ease: easeSoft }, 1.55);
  tl.fromTo(q('.hud-item'), { opacity: 0 }, { opacity: 1, duration: 0.8, ease: easeSoft, stagger: 0.08 }, 2.15);

  const done = () => document.documentElement.classList.remove('motion-pending');
  tl.call(done);
  const fallback = window.setTimeout(done, 4000);

  return {
    timeline: tl,
    finish: () => tl.progress(1),
    kill: () => {
      window.clearTimeout(fallback);
      tl.kill();
    },
  };
}
