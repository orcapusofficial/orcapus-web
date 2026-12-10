# Orcapus website — notes for Claude

## Stack and layout

- `frontend/`: Vite + React 18 single-page site, deployed on Netlify (`netlify.toml` at the repo root builds `frontend/` and publishes `frontend/dist`).
- `backend/`: FastAPI service on Render. Netlify proxies `/api/*` to it; the rule lives in both `netlify.toml` and `frontend/public/_redirects`. Keep both.
- `frontend/src/components/`: one component (plus its CSS) per section.
- `frontend/src/data/products.js`: the product list. Adding a product means adding one object there.
- `frontend/src/data/land-dots.*`: globe land dots, generated at build time by `frontend/scripts/gen-land-dots.mjs`. Never import d3/topojson at runtime.

## Design tokens

Defined in `frontend/src/index.css` `:root`:

- `--bg #050505`, `--bg-2 #0b0b0b`, `--ink #fafafa`, `--muted #a7a6a6`, `--nav #b6b5b5`, `--line rgba(255,255,255,.10)`
- **One accent only: `--accent #09B264`** (Orcapus green, sampled from the logo), with `--accent-soft`.
- Easing: `--ease-out cubic-bezier(.22,1,.36,1)`, `--ease-soft cubic-bezier(.16,1,.3,1)`.
- Font: Manrope variable, self-hosted via `@fontsource-variable/manrope`. No Google Fonts requests. Headlines weight 500, letter-spacing -0.02em; body weight 400 in `--muted`.
- Buttons: primary is a white pill (`#fff` on `#050505`, radius 999px); secondary is a plain white text link. Hover is `filter: brightness(1.08)` over 140ms. Focus-visible: `outline: 2px solid #fff; outline-offset: 3px`.
- Glass panels (`.glass`) are used only for the mobile menu and its toggle.

### Banned effects

Do not reintroduce any of these:

- cyan `#00D4FF` or mint `#00E5A0`, or any second accent colour
- decorative gradients on text, titles, buttons or section backgrounds (allowed: the glass panel background, the logo crescent fade, the SynkOver shine)
- shimmer on buttons, glowing box-/text-/drop-shadows, hover scaling
- a scroll progress bar, cursor parallax, any parallax, smooth-scroll libraries
- underlines or gradients on section titles

## Content rule

Never write, rewrite or "fix" site copy without asking Deena first. All copy stays word for word. Only nav and section labels (e.g. "Products") may be added.

## Motion rules

- There is exactly **one** signature Orcapus moment: the Earth-to-O scroll sequence (globe turns to night, becomes the logo O, wordmark forms).
- The SynkOver card carries SynkOver's own launch animation (S spin, slide, "ynkover" wipe, shine). It is SynkOver's brand, not Orcapus's.
- Everything else only fades and rises 16px once on enter.
- GSAP: run animations inside `useLayoutEffect` with `gsap.context()` and call `ctx.revert()` on cleanup (safe under StrictMode).

## Products

- Every product card uses **that product's own brand colour and real logo assets** (under `frontend/public/products/<name>/`), never redrawn geometry and never Orcapus green.
- Products are driven by `frontend/src/data/products.js`. Render only real products: no placeholders.

## Don't touch without asking

- The contact form contract: it POSTs JSON `{ name, email, message }` to `/api/contact` and handles `message` / `detail` from the response.
- Anything in `backend/`.
