/**
 * Orcapus products.
 * Adding a product = adding one object here. Render only real products.
 *
 * Each product uses its own brand colour and its real logo assets
 * (under public/products/<id>/), never redrawn geometry.
 *
 * Chapter VI flies each product's mark (logo.mark, sampled from the real
 * image) as a moon around the Orcapus O, in its brand colour, with the readout
 * "PRODUCT 0n · NAME · <readout>"; clicking it opens `url`.
 *
 * logo.layout values are measured from the product's lockup reference and
 * expressed as multiples of the mark's height, so the lockup scales cleanly.
 */

export const products = [
  {
    id: 'synkover',
    name: 'SynkOver',
    url: 'https://synkover.com',
    brandColor: '#7800FF',
    readout: 'Android',
    logo: {
      mark: { src: '/products/synkover/s-mark.png', width: 792, height: 720 },
      text: { src: '/products/synkover/ynkover.png', width: 887, height: 184 },
      // From "synkover logo with text.png": S is 375px tall; the text starts
      // 415px right of the S's left edge, 112px below its top, and is 276px tall.
      layout: { textX: 1.107, textY: 0.299, textHeight: 0.736 },
    },
  },
];
