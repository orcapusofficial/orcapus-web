/**
 * Our Products → DOM: each product crater's on-screen point, written by the
 * World every frame (after it renders), read by ProductImpact.jsx through a
 * listener so the badges never lag the particles by a frame.
 *   items[k] = { x, y (the rim ellipse's centre, viewport px), diameter
 *                (its major axis, px), height (its on-screen height, px),
 *                purpleX (the middle of the purple floor's on-screen extent, px), normal (camera space),
 *                facing (−1..1, toward the camera), inView }
 * And back: `hover` = the product whose badge is hovered or focused (−1 =
 * none); the World brightens and breathes that badge's coloured area.
 */
export const impactView = {
  items: [],
  listeners: new Set(),
  hover: -1,
};
