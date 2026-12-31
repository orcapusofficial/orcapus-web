/**
 * Lenis smooth scroll, synced with ScrollTrigger and driven from gsap.ticker
 * (the same loop that renders the particle world).
 *
 * ScrollTrigger does not refresh itself on resize: Story.jsx rebuilds the
 * timeline on resize and restores the story's progress, so rotating a phone
 * or changing the window height never jumps the story. The mobile address
 * bar never rebuilds it either: on touch screens track units come from a height
 * frozen in motion/viewport.js (live units, lvh included, can change with the
 * bar), and ignoreMobileResize keeps ScrollTrigger from reacting to it.
 *
 * Touch: Lenis smooths only the wheel (syncTouch stays off), so phones keep
 * their native momentum scrolling. ScrollTrigger.normalizeScroll is not used:
 * it would take over touch scrolling in JS, fighting Lenis for the scroll
 * position and replacing iOS's own momentum. Instead, Story.jsx hides each
 * chapter's fixed text whenever the real scroll position is outside that
 * chapter, so a fling never leaves text behind.
 */
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger } from '../motion/gsap';

let current = null;

/** The live Lenis instance (null before the story mounts). */
export const getLenis = () => current;

/** Smoothly scroll to an element, offset by the header for normal-flow sections. */
export function scrollToTarget(target, { offset = 0, immediate = false } = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (current) current.scrollTo(el, { offset, immediate, force: true });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset });
}

export function startSmoothScroll() {
  ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load', ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1.1, anchors: true });
  current = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(raf);
    lenis.destroy();
    if (current === lenis) current = null;
  };
}
