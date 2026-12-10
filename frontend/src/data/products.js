/**
 * Orcapus products.
 * Adding a product = adding one object here. Render only real products.
 *
 * Each product uses its own brand colour and its real logo mark (under
 * public/products/<id>/), never redrawn geometry.
 *
 * Our Products plays one impact per product, in list order: an
 * asteroid in brandColor strikes the Earth at impactLatLon ([lat, lon] in
 * degrees), the camera dives into the crater and the product's badge (a
 * brandColor circle with markAsset centred) is revealed there. Clicking it
 * floods the screen with transitionColor, then opens `url` in the same tab.
 * The crater stays on the globe as a glowing marker for the rest of the page.
 * Up to 4 products (the shader's impact slots).
 */

export const products = [
  {
    id: 'synkover',
    name: 'SynkOver',
    url: 'https://synkover.com',
    brandColor: '#7800FF',
    transitionColor: '#7800FF', // the full-screen flood on click
    markAsset: '/products/synkover/s-mark.png', // the real white S mark
    impactLatLon: [13.08, 80.27], // Chennai, where it's built
  },
];

export const MAX_IMPACTS = 4;
export const impactProducts = products.slice(0, MAX_IMPACTS);
