# Orcapus website

The site at [orcapus.com](https://www.orcapus.com): **Every Era**, one continuous scroll film. A single three.js particle world sits behind the page and changes shape chapter by chapter as you scroll. All motion is scrubbed by scroll, forwards and backwards.

## The scroll film

1. **Opening:** dust gathers into the Earth (a short time-based intro; scrolling early finishes it).
2. **I · dot-com:** a giant particle ".com" multiplies while a stock-chart line climbs, spikes and crashes; the letters shatter.
3. **II · AI:** a brain built as a neural network opens out into a growing knowledge graph, which then dissolves.
4. **III · Quantum:** superposition flicker that settles into a calm sphere.
5. **IV · Why We Exist:** the Earth becomes the O of the Orcapus logo, then the wordmark; the logo docks into the header.
6. **V · Our Products:** particles stream out of the header logo into the Earth. For each product, an asteroid in its brand colour strikes the Earth, the camera dives to the crater, and the product's badge (its real mark and name, linking to the product) is revealed there. The globe then dissolves.
7. **VI · What We Engineer:** over faint horizontal data streams.
8. **VII · Principles:** Clarity (a precise grid), Longevity (slow expanding rings), Purpose (streams converging to one green point).
9. **VIII · Contact:** the contact form, then the footer.

## Stack

- **Vite + React 18** (`frontend/`)
- **three.js** for the particle world: one `Points` with custom shaders, precomputed shape targets
- **GSAP ScrollTrigger:** one master timeline scrubbed by scroll
- **Lenis** for smooth scrolling
- Fonts, all self-hosted: **General Sans** (UI, body, headlines), **Instrument Serif** italic (emphasis), **Geist Mono** (readouts)
- Hosted on **Netlify**; the contact form uses **Netlify Forms**

## Folder layout

```
frontend/
├── index.html              # includes the hidden static "contact" form for Netlify Forms
├── public/products/<id>/   # each product's real logo assets
└── src/
    ├── world/              # the particle world: World.jsx (renderer), shaders.js,
    │                       # worldState.js (values the timeline tweens), shapes/
    ├── story/              # the scroll story: chapters.js (chapter registry and timeline),
    │                       # Story.jsx, ProductImpact.jsx, Engineering/Contact chapters
    ├── content/eras.js     # chapter copy (also purpose.js, engineering.js, principles.js)
    ├── data/products.js    # the product list
    ├── components/         # Header, Contact form, RevealHeading
    └── motion/             # GSAP setup and shared easings
backend/                    # FastAPI contact service (deprecated, see backend/README.md)
netlify.toml                # build settings, redirects, headers
```

`CLAUDE.md` holds the detailed design and motion rules.

## Adding a product

Add one object to `frontend/src/data/products.js` and put its logo assets in `frontend/public/products/<id>/`:

```js
{
  id: 'synkover',
  name: 'SynkOver',
  url: 'https://synkover.com',
  brandColor: '#7800FF',
  transitionColor: '#7800FF',                 // full-screen flood on click
  markAsset: '/products/synkover/s-mark.png', // real white mark
  impactLatLon: [13.08, 80.27],               // where it lands on the Earth
}
```

Each product gets its own impact in Our Products, in list order (up to 4). No other code changes are needed.

## Local development

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

- `npm run dev:host` serves on your network for phone testing: open `http://<your PC's LAN IP>:5173` on a phone on the same Wi-Fi.
- Add `?fps` to the URL for an FPS readout.
- `npm run gen:mask` regenerates the Earth's land mask (`src/data/land-mask.json`, committed).

## Build and deploy

```bash
cd frontend
npm run build      # outputs frontend/dist
npm run preview    # serve the build locally
```

Netlify builds from `netlify.toml` at the repo root (`cd frontend && npm install && npm run build`, publishing `frontend/dist`). Pull requests get Netlify deploy previews.

## Contact form

The form is handled by **Netlify Forms** (form name `contact`, fields `name`, `email`, `message`, honeypot `bot-field`).

- Netlify detects the form at build time from the hidden static form in `frontend/index.html`. It must list the same fields as the React form in `src/components/Contact.jsx`; update both together.
- Submissions only work on a Netlify deploy; on localhost the form shows its error message.
- Submissions and email notifications are managed in the Netlify dashboard (Forms).

The old FastAPI backend and the `/api/*` proxy (in `netlify.toml` and `frontend/public/_redirects`) are still in the repo and will be removed once Netlify Forms is confirmed working in production.

## License

Proprietary. All rights reserved © 2026 Orcapus.
