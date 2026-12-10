# Orcapus Frontend

React frontend for the Orcapus website. Built with Vite for fast development.

## Features

- Every Era scroll film: one story scrubbed by scroll (GSAP ScrollTrigger + Lenis)
- three.js particle world behind the page, changing shape chapter by chapter
- Contact form via Netlify Forms
- Fully responsive design
- Typography-driven, minimal UI

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run development server:
```bash
npm run dev
```

3. Open http://localhost:5173

For phone testing, run `npm run dev:host` and open `http://<your PC's LAN IP>:5173` on the phone (same Wi-Fi). Add `?fps` to the URL for an FPS overlay.

## Build

```bash
npm run build
```

Output will be in the `dist/` directory.

## Project Structure

```
frontend/
├── public/
│   ├── logo.png
│   └── products/synkover/
├── scripts/
│   └── gen-land-mask.mjs
├── src/
│   ├── assets/fonts/       # General Sans
│   ├── components/         # Header, Contact, RevealHeading
│   ├── content/            # eras.js, purpose.js, engineering.js, principles.js
│   ├── data/               # products.js, land-mask.json
│   ├── motion/             # GSAP setup, easings
│   ├── story/              # chapters.js, Story.jsx, ProductImpact.jsx, chapters
│   ├── world/              # World.jsx, shaders.js, worldState.js, shapes/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html              # incl. hidden Netlify form
├── package.json
└── vite.config.js
```

## Design System

### Colors
- Stage: `#050505`
- Accent: `#09B264` (Orcapus green, the only accent)
- SynkOver purple: `#7800FF` (only in its impact, crater and badge)

### Typography
- General Sans (UI, body, headlines), Instrument Serif italic (emphasis), Geist Mono (readouts), all self-hosted
- Responsive font sizes with `clamp()`
- Generous line-height for readability

### Spacing
- xs: 0.5rem
- sm: 1rem
- md: 2rem
- lg: 4rem
- xl: 6rem

## Sections

1. **Opening** - Dust gathers into the Earth
2. **Dot-com Era**
3. **AI Era**
4. **Quantum Era**
5. **Why We Exist** - The Earth becomes the logo
6. **Our Products** - Product impacts on the Earth
7. **What We Engineer** - Capabilities
8. **Principles** - Clarity, Longevity, Purpose
9. **Contact** - Form + email
10. **Footer** - Credits

## API Integration

The contact form submits to Netlify Forms (form name `contact`). The hidden static form in `index.html` must have the same fields as the React form in `Contact.jsx`. Submissions only work on a Netlify deploy.
