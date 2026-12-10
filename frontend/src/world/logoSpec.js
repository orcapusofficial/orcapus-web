/**
 * frontend/public/logo.png (2048 × 1674, transparent). The ink sits in a small
 * part of the canvas, so both the DOM image and the particle logo use the same
 * crop box (image pixels, measured from the file with an 8 px margin). The
 * particle logo is sampled from the image inside this box, in coordinates
 * normalised to it (u right, v down), and the World maps those onto the
 * on-screen box of the <img> wrapper, so the hand-off is pixel-exact.
 */
export const LOGO = {
  src: '/logo.png',
  width: 2048,
  height: 1674,
  crop: [198, 638, 1774, 1078], // x0, y0, x1, y1
};
LOGO.cropW = LOGO.crop[2] - LOGO.crop[0];
LOGO.cropH = LOGO.crop[3] - LOGO.crop[1];
