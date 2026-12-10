/**
 * Lenis smooth scroll, synced with ScrollTrigger and driven from gsap.ticker
 * (the same loop that renders the particle world).
 */
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger } from '../motion/gsap';

export function startSmoothScroll() {
  const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.1, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(raf);
    lenis.destroy();
  };
}
