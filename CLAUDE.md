# Orcapus website — notes for Claude

## Concept: "Every Era"

The site is one continuous scroll film: a single three.js particle world behind the page, told in chapters (Opening → I dot-com → II AI → III quantum → IV Purpose / Earth becomes the O → V Principles → VI Products → VII Engineering → VIII Contact → Footer). **All chapters are built.** Each era illustrates itself and moves differently: dot-com is a giant particle ".com" whose copies multiply while a stock-chart line climbs, spikes and crashes, then the letters shatter (one dim dot remains); AI is a brain built as a neural network; the camera zooms in and its nodes open out into a sprawling knowledge graph that sprouts faster and faster, then dissolves (nodes drift away, links snap) to a small held network; quantum is uncertainty that settles (superposition flicker, then a calm sphere). Chapter IV (Purpose) settles back into the Earth, which becomes the O of the logo, then the wordmark; logo.png takes over exactly. Chapter V (Principles): the crisp logo flies into the header and is the header logo from then on; one principle at a time over a dim world (Clarity: a precise grid; Longevity: slow expanding rings; Purpose: streams into one green point). Chapter VI (Products): the particle world dims to a faint starfield and a crisp DOM/SVG product system sits above it: the Orcapus O (cut from logo.png into `public/brand/orcapus-o.png`, never redrawn) inside 3 thin tilted orbit rings, each product an app icon on its own ring joined to the O by a filament (hover/focus pauses and lifts it; click expands the icon into a full-screen flood in its `transitionColor`, then opens the product). Chapters VII (Engineering) and VIII (Contact) are ordinary sections that scroll over the world (slow data streams; then a small Earth rising from the bottom edge). Pacing: Opening 100lvh, each pinned chapter 160lvh, no dead holds. Header links land at their chapter starts (About → IV, Products → VI, Engineering → VII, Principles → V, Contact → VIII). No corner readouts (no plate, no particle counter); only the `?fps` debug overlay.

## Stack and layout

- `frontend/`: Vite + React 18, deployed on Netlify (`netlify.toml` at the repo root builds `frontend/` and publishes `frontend/dist`).
- `backend/`: FastAPI service on Render. Netlify proxies `/api/*` to it; the rule lives in both `netlify.toml` and `frontend/public/_redirects`. Keep both.
- `frontend/src/world/`: the particle world.
  - `World.jsx`: one fixed full-screen `<canvas>`, one `THREE.Points`, plus one `THREE.LineSegments` for the brain's and the knowledge graph's links together (max 2,000 desktop / 1,000 phone; hidden when neither is on screen). The ".com" shapes wait for General Sans (`document.fonts.load`), the logo shapes for logo.png: every other shape is built at start-up. Chapter I's scene is fitted, in px, into the space below the Chapter I copy (`[data-world-anchor="era-1"]`) through the current camera. Chapter IV maps the logo's crop box onto the on-screen box of `[data-world-anchor="logo"]` through the current camera (`camBreath` is 0 from there on so the mapping is exact). Renders from `gsap.ticker` (the same loop as Lenis and ScrollTrigger), skips frames while the tab is hidden. `?fps` shows an FPS readout. In dev only, `window.__world` exposes the camera and mappings for checks.
  - `worldState.js`: plain values that timelines write and the render loop reads (`from`/`to` shape names, `gather`, `mix`, `lag`, per-shape effects, camera, plate…). Tween these, never three.js objects. Never name a state key `stagger` (GSAP reserves it): the per-particle mix stagger is `lag`.
  - `shapes/`: dust, earth (`earthFull` = every particle on the sphere; `earthEnd` = the same targets, placed at the bottom edge for Chapter VIII), dotcom (`.com` giant + boom: copies and chart line; letterforms sampled from General Sans on an offscreen canvas by `text.js`), brain (network), graph (knowledge graph: clusters with birth times, sprouting from their parent), quantum, sphere, logo (oring, logo), principles (grid: exact lattice points with no resting drift; rings; converge), streams. Each is a precomputed `Float32Array` target (`position`, optional `alt` second position, `style` = colour mix, brightness, size, shape tag) built once with a seeded PRNG; `aRand` has its own seed and is passed to shapes that need it (the graph holds its root cluster on the lowest-`aRand` particles, which are also Chapter I's remnant dot). The World binds the current pair as `aFrom`/`aTo` (+ `aFromAlt`/`aToAlt`) and uploads every shape at start-up.
  - `shaders.js`: each side of the pair is placed by its shape kind and that **shape's** effect (boom burst/spike/crash/chart fade, brain frenzy, graph grow/frenzy/dissolve, quantum superposition/breath, logo fade, Earth spin with `lock`, ring rotations, principle rings/converge on the clock, streams), then the two are mixed per particle (eased, staggered by `aRand` × `lag`); ABC-flow drift × `uNoise`, size attenuation, overall `uDim` (the world is dimmer from Chapter V on so the words lead); soft-dot fragment, white → `#09B264`. Edge shaders: pulses along edges, graph links sprout from their parent cluster, snap with a flash when the first of an edge's nodes starts to drift.
  - `logoSpec.js`: logo.png's size and the crop box around its ink, shared by the `<img>` wrapper (Story.jsx) and `logoSamples.js`, which reads the image's pixels (green → crescent, leftmost white shape → O ring, the rest → letters). **Never redraw the logo or pick a font for it: sample logo.png.**
  - `landMask.js` reads `src/data/land-mask.json` (1-bit 720×360 equirectangular mask, generated by `npm run gen:mask` from `scripts/gen-land-mask.mjs`, committed). d3-geo / topojson / world-atlas are devDependencies only: never import them at runtime.
- `frontend/src/story/`: the scroll story.
  - `chapters.js`: the chapter registry (plate, length in track units = lvh, `build(tl, …)` adding tweens to the one scrubbed master timeline; timeline time = track units of scroll). Pinned chapters have a fixed `length`; flow chapters (VII, VIII) have a `flow` selector and take their length from their section's height. Adding a chapter = an entry here, its copy in `content/` (`eras.js`; Chapter IV's is `purpose.js`, V's `principles.js`, VII's `engineering.js`, all word for word from the earlier components; rendered by `Story.jsx` / `EngineeringChapter.jsx`), and any new shape in `world/shapes/`. After the opening, use `ft()` (fromTo with `immediateRender: false`) so building the timeline never disturbs earlier state; switch shape pairs with `tl.set` only where the old pair is at `mix: 1` and the new starts at `mix: 0`. Toggle DOM visibility with `ft()` and explicit from-values, never `tl.set` (a set records whatever it finds on first render, which after a restore jump can be wrong). **Text sits perfectly level:** text never moves through `transform` (no skew, no rotation). Reveals tween CSS variables read by the individual `translate` property: `--ly` (% of the line) plus opacity for line masks, `--ty` (px) for copy blocks; each element declares its own default so nothing inherits a parent's offset, and every text element keeps `transform: none` at every scroll position.
  - `Story.jsx`: scroll track (lvh units, anchors per pinned chapter), fixed copy stage, the flow sections, the logo flight layer (a portal above the header), master ScrollTrigger timeline. The timeline is rebuilt when the width or the lvh unit changes (rotation, window height; the mobile address bar does not) and once fonts are ready, then jumps straight back to the same chapter and fraction of it. Lenis and the intro run once. `openingIntro.js`: the time-based load sequence. `scroll.js`: Lenis synced with ScrollTrigger, plus `scrollToTarget` for the header links. `ProductOrbit.jsx`: Chapter VI's product system, drawn every frame from worldState `prodRings` / `prodO` / `prodArrive` / `prodConnect` (scrubbed), icons orbiting on the clock (~40s), the real `<a href>` on each icon, the flood (a portal above the header) and the `pageshow` reset. `EngineeringChapter.jsx`, `ContactChapter.jsx` (wraps the unchanged `components/Contact.jsx`, plus the footer band). Lenis `lerp 0.10`, `wheelMultiplier 1.1`; ScrollTrigger `scrub: 0.4`.
- `frontend/src/content/eras.js`: era lines. They are **drafts** marked `// DRAFT — Deena to finalise`.
- `frontend/src/components/`: Header and Contact (in use), RevealHeading (used by Contact). Hero and ProductCard are left over from the static site and unused (ask before deleting).
- `frontend/src/data/products.js`: the product list. Adding a product means adding one object there (name, url, brandColor, transitionColor, mark asset); it takes the next free orbit ring in Chapter VI (up to 3) with its own icon, colour and filament.
- `frontend/src/motion/`: GSAP + ScrollTrigger registration, shared easings.

## Performance budget

- 60,000 particles on desktop; 18,000 when width < 768px or `hardwareConcurrency <= 4`. Pixel ratio `min(dpr, 2)`, 1.5 on mobile. No post-processing.
- three.js imported by name only (never `import * as THREE`). Vendor chunks: `three`, `motion` (gsap + lenis), `react`. Total JS ceiling ~270 KB gzipped.

## Design tokens

Defined in `frontend/src/index.css` `:root`:

- `--bg #050505`, `--bg-2 #0b0b0b`, `--ink #fafafa`, `--muted #a7a6a6`, `--nav #b6b5b5`, `--line rgba(255,255,255,.10)`
- **One accent only: `--accent #09B264`** (Orcapus green). SynkOver's `#7800FF` appears only in the Products chapter.
- Easing: `--ease-out cubic-bezier(.22,1,.36,1)`, `--ease-soft cubic-bezier(.16,1,.3,1)`.
- Fonts, all self-hosted (no Google Fonts requests):
  - `--font-sans`: General Sans (Fontshare, `src/assets/fonts/`, licence included) for UI, body and headlines.
  - `--font-serif`: Instrument Serif Italic (`@fontsource/instrument-serif`), for **one** emphasis word or phrase per headline, ~4% larger (`.serif`).
  - `--font-mono`: Geist Mono (`@fontsource/geist-mono`) for readouts: uppercase, 11–12px, +0.08em, `rgba(255,255,255,.55)` (`.readout`).
- Display type (`.display`): General Sans 500, `clamp(56px, 8.5vw, 144px)`, letter-spacing -0.035em, line-height 0.95.
- Buttons: primary is a white pill (`#fff` on `#050505`, radius 999px); secondary is a plain white text link. Hover is `filter: brightness(1.08)` over 140ms. Focus-visible: `outline: 2px solid #fff; outline-offset: 3px`.
- Glass: `.glass` for the mobile menu and its toggle; the header becomes a blurred dark glass bar after 40px of scroll.
- Grain: fixed SVG noise overlay at ~4% opacity, `pointer-events: none`.
- Side margin: `--pad-x` = `clamp(24px, 6vw, 96px)` for every chapter, section and the header. Chapter copy is centred vertically unless the chapter needs otherwise (the Opening sits at the bottom; Chapter I and phone era copy sit at the top so the world has room below).
- No corner readouts (no chapter plate, no particle counter).

### Banned effects

Do not reintroduce any of these:

- cyan `#00D4FF` or mint `#00E5A0`, or any second accent colour
- decorative gradients on text, titles, buttons or section backgrounds (allowed: the glass panel background, the logo crescent fade, the SynkOver shine, the product card's cursor light, and light inside the particle world such as the Earth's rim)
- shimmer on buttons, glowing box-/text-/drop-shadows, neon, hover scaling
- a scroll progress bar, cursor parallax
- CSS `scroll-behavior: smooth` (Lenis owns scrolling)

## Content rule

Never write, rewrite or "fix" site copy without asking Deena first. All copy stays word for word. Only nav and section labels may be added. The era lines in `content/eras.js` are Deena's drafts: don't change them either.

## Motion rules

- Story motion is scrubbed by the one master timeline and must scrub backwards exactly: set state with tweens / `tl.set`, never with one-off callbacks.
- The opening load sequence is time-based (dust gathers into the Earth over 2.4s); scrolling early finishes it.
- The SynkOver card carries SynkOver's own launch animation (S spin, slide, "ynkover" wipe, shine). It is SynkOver's brand, not Orcapus's.
- The full motion plays for every visitor (no reduced-motion variant: Deena's decision).
- GSAP: run animations inside `useLayoutEffect` with `gsap.context()` and call `ctx.revert()` on cleanup (safe under StrictMode).

## Products

- Every product card uses **that product's own brand colour and real logo assets** (under `frontend/public/products/<name>/`), never redrawn geometry and never Orcapus green.
- Products are driven by `frontend/src/data/products.js`. Render only real products: no placeholders.

## Testing on a phone

`npm run dev:host` (or `npm run dev -- --host`) in `frontend/`, then open `http://<PC LAN IP>:5173` on the phone (same Wi-Fi; allow Node through Windows Firewall if asked). Add `?fps` for the FPS readout.

## Don't touch without asking

- The contact form contract: it POSTs JSON `{ name, email, message }` to `/api/contact` and handles `message` / `detail` from the response.
- Anything in `backend/`.
