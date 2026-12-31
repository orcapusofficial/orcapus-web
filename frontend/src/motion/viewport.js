/**
 * The story's viewport height.
 *
 * Phone browsers slide their address bar in and out while scrolling. Some
 * (Chrome on iOS) resize the whole page when they do, lvh included, so
 * anything measured from the live height moves under the reader's finger.
 * On touch screens the height is therefore measured once, and again only when
 * the width changes (rotation), and published as CSS variables on <html>:
 *   --vu     1% of that height: every story length and vh-like size uses it
 *   --cover  the tallest the page can get, for the full-screen canvas
 * Desktop sets neither: the CSS falls back to 1vh and 100%.
 *
 * Imported first by the world and the story, so its resize listener runs
 * before theirs.
 */
export const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

let width = 0;
let height = 0;

function measure() {
  width = window.innerWidth;
  height = window.innerHeight;
  const { width: sw, height: sh } = window.screen;
  const tallest = width > height ? Math.min(sw, sh) : Math.max(sw, sh);
  const root = document.documentElement.style;
  root.setProperty('--vu', `${height / 100}px`);
  root.setProperty('--cover', `${Math.max(tallest, height)}px`);
}

if (isTouch) {
  measure();
  // Rotation: some browsers report the new width before the new height, so look
  // again as it settles and tell everyone if the height moved.
  let settle = [];
  const recheck = () => {
    if (window.innerHeight === height) return;
    measure();
    window.dispatchEvent(new Event('resize'));
  };
  window.addEventListener('resize', () => {
    if (window.innerWidth === width) return;
    measure();
    settle.forEach(window.clearTimeout);
    settle = [150, 500, 1000].map((ms) => window.setTimeout(recheck, ms));
  });
}

/** A phone held sideways: copy on the left, the world on the right (Story.css
 * has the matching media query). */
const sideways = window.matchMedia('(orientation: landscape) and (max-height: 500px) and (hover: none) and (pointer: coarse)');
export const isSideways = () => sideways.matches;

/** A phone, upright or sideways: the one check behind every phone setting of
 * the particle world. Never by height alone, so a short laptop window is not one. */
export const isPhone = () => window.innerWidth < 768 || isSideways();

/** The frozen height on touch screens; null on desktop (use the live one). */
export const storyHeight = () => (isTouch ? height : null);
