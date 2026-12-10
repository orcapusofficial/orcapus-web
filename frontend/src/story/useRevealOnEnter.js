/**
 * Reveals elements once as they enter the viewport (time-based, not scrubbed):
 * every match of `selector` inside the ref'd element fades and rises in, and
 * items entering together are staggered by 60ms. Content scrolls normally.
 */
import { useEffect } from 'react';

export function useRevealOnEnter(ref, selector) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const items = Array.from(root.querySelectorAll(selector));
    items.forEach((el) => el.classList.add('pre-reveal'));
    if (typeof IntersectionObserver === 'undefined') {
      items.forEach((el) => el.classList.add('is-in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        let k = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          el.style.transitionDelay = `${k++ * 60}ms`;
          el.classList.add('is-in');
          io.unobserve(el);
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ref, selector]);
}
