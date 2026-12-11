# Orcapus Website

<div align="center">

![Orcapus Logo](frontend/public/logo.png)

**Engineering Every Era**

A scroll-film website built with React and a three.js particle world, showcasing Orcapus's engineering capabilities and philosophy.

[![React](https://img.shields.io/badge/React-18.3.1-61dafb?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4.21-646cff?logo=vite)](https://vitejs.dev/)
[![three.js](https://img.shields.io/badge/three.js-0.187.0-000000?logo=threedotjs)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-3.15.1-0ae448?logo=greensock)](https://gsap.com/)

[Live Demo](#) • [Report Bug](mailto:contact@orcapus.com)

</div>

---

## Table of Contents

- [About](#about)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Application](#running-the-application)
- [Deployment](#deployment)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)
- [Contact](#contact)

---

## About

Orcapus is a technology company building products through thoughtful technology, designed for humanity. This website serves as our digital presence, showcasing our engineering capabilities, current projects, and core philosophy.

### Key Highlights

- **Responsive Design**: Mobile-first, fully responsive across all devices
- **Dark Theme**: Engineering-first aesthetic with subtle green accents
- **Performance Optimized**: Fast load times with Vite bundling
- **Production Ready**: Comprehensive error handling and validation

---

## Features

### Frontend Sections

1. **Opening** - Dust gathers into the Earth
2. **Dot-com Era** - A particle ".com" multiplies while a stock chart climbs and crashes
3. **AI Era** - A neural-network brain opens into a growing knowledge graph
4. **Quantum Era** - Superposition flicker that settles into a calm sphere
5. **Why We Exist** - The Earth becomes the O of the logo, which docks into the header
6. **Our Products** - Each product lands on the Earth as an asteroid in its brand colour; its badge links to the product
7. **What We Engineer** - Five core technical competencies:
   - Adaptive Intelligence Pipelines
   - Scalable Distributed Systems
   - Automation & Orchestration Layers
   - Security-First System Foundations
   - Real-Time Communication & Sync Engines
8. **Principles** - Clarity, Longevity, Purpose
9. **Contact** - Contact form via Netlify Forms
10. **Footer** - Company information

### Technical Features

- **Responsive Design** with CSS Grid and Flexbox
- **Particle World** with three.js: one particle system that changes shape chapter by chapter
- **Scroll-Scrubbed Story** with GSAP ScrollTrigger and Lenis
- **Contact Form** via Netlify Forms
- **Error Handling** with user-friendly messages
- **Hot Module Replacement** for rapid development

---

## Technology Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3.1 | UI library |
| **Vite** | 5.4.21 | Build tool and dev server |
| **three.js** | 0.187.0 | Particle world (WebGL) |
| **GSAP** | 3.15.1 | ScrollTrigger timeline for the scroll story |
| **Lenis** | 1.3.30 | Smooth scrolling |
| **General Sans** | - | UI, body and headline font (self-hosted, Fontshare) |
| **Instrument Serif** | 5.3.1 | Emphasis font (`@fontsource/instrument-serif`) |
| **Geist Mono** | 5.3.1 | Readout font (`@fontsource/geist-mono`) |
| **Plain CSS** | - | Global and per-component stylesheets |
| **ES6+** | - | Modern JavaScript features |

---

## Project Structure

```
orcapus-web/
├── frontend/                  # React frontend application
│   ├── public/
│   │   ├── logo.png          # Company logo (sampled by the particle world)
│   │   ├── products/
│   │   │   └── synkover/     # SynkOver's real logo assets
│   │   └── _redirects        # Netlify redirects (SPA fallback)
│   ├── scripts/
│   │   └── gen-land-mask.mjs # Generates src/data/land-mask.json
│   ├── src/
│   │   ├── assets/
│   │   │   └── fonts/        # General Sans (self-hosted, licence included)
│   │   ├── components/       # Header, Contact form, RevealHeading
│   │   │   ├── Header.jsx
│   │   │   ├── Header.css
│   │   │   ├── Contact.jsx   # Contact form (Netlify Forms)
│   │   │   ├── Contact.css
│   │   │   └── RevealHeading.jsx
│   │   ├── content/          # Chapter copy
│   │   │   ├── eras.js
│   │   │   ├── purpose.js
│   │   │   ├── engineering.js
│   │   │   └── principles.js
│   │   ├── data/
│   │   │   ├── products.js   # Product list (one entry per product)
│   │   │   └── land-mask.json
│   │   ├── motion/           # GSAP setup and shared easings
│   │   ├── story/            # The scroll story
│   │   │   ├── chapters.js   # Chapter registry and master timeline
│   │   │   ├── Story.jsx
│   │   │   ├── Story.css
│   │   │   ├── ProductImpact.jsx
│   │   │   ├── EngineeringChapter.jsx
│   │   │   └── ContactChapter.jsx
│   │   ├── world/            # The three.js particle world
│   │   │   ├── World.jsx     # Renderer and render loop
│   │   │   ├── shaders.js
│   │   │   ├── worldState.js # Values the timeline tweens
│   │   │   └── shapes/       # Particle shapes (Earth, brain, graph, logo...)
│   │   ├── App.jsx           # Main app component
│   │   ├── main.jsx          # React entry point
│   │   └── index.css         # Global styles and design tokens
│   ├── index.html            # HTML template (incl. hidden Netlify form)
│   ├── package.json          # Node dependencies
│   ├── package-lock.json
│   ├── vite.config.js        # Vite configuration
│   └── .gitignore
│
├── .gitignore                # Root gitignore
├── README.md                 # This file
└── PROJECT_SUMMARY.md        # Project documentation
```

---

## Getting Started

### Prerequisites

Ensure you have the following installed on your system:

- **Node.js** `18` or higher - [Download Node.js](https://nodejs.org/)
- **npm** `9+` or **yarn** `1.22+` (comes with Node.js)
- **Git** - [Download Git](https://git-scm.com/downloads)

Verify installations:

```bash
node --version    # Should show v18+
npm --version     # Should show 9+
```

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/orcapusofficial/orcapus-web.git
cd orcapus-web
```

#### 2. Frontend Setup

```bash
# Navigate to frontend directory (from root)
cd frontend

# Install dependencies
npm install
```

### Running the Application

#### Start Frontend Server

```bash
cd frontend
npm run dev
```

Frontend will be available at: http://localhost:5173

For phone testing on the same Wi-Fi, run `npm run dev:host` and open `http://<your PC's LAN IP>:5173` on the phone. Add `?fps` to the URL for an FPS overlay.

---

## Deployment

### Frontend Deployment

#### Option 1: Netlify

The site deploys on Netlify from `netlify.toml` at the repo root:

- Build Command: `cd frontend && npm install && npm run build`
- Publish Directory: `frontend/dist`
- Pull requests get Netlify deploy previews.

In the Netlify dashboard, enable form detection (Forms) and set up email notifications for the `contact` form.

#### Option 2: Static Hosting

```bash
npm run build
# Upload dist/ contents to S3, Azure Blob, etc.
```

---

## Development

### Code Style

**JavaScript (Frontend):**
- Use ES6+ features
- Functional components with hooks
- CSS Modules for component styling

### Running Tests

```bash
# Frontend tests
cd frontend
npm test
```

### Building for Production

```bash
# Frontend - create optimized build
cd frontend
npm run build       # Creates dist/ folder
npm run preview     # Preview production build locally
```

---

## Troubleshooting

### Common Issues

#### Contact form not submitting

**Issue**: The form shows an error message on submit

**Solution**:
1. Netlify Forms only works on a Netlify deploy; on localhost the form always shows the error message
2. Check that form detection is enabled in the Netlify dashboard and that a form named `contact` is listed under Forms
3. The hidden static form in `frontend/index.html` must have the same fields as the React form in `Contact.jsx`

#### Port already in use

**Issue**: `Address already in use: 5173`

**Solution**:
```bash
# Windows - Kill process on port
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5173 | xargs kill
```

---

## Contributing

We welcome contributions! To contribute:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines

- Write clear commit messages
- Add tests for new features
- Update documentation as needed
- Follow existing code style
- Test on multiple browsers/devices

---

## License

This project is proprietary software. All rights reserved © 2026 Orcapus.

Unauthorized copying, modification, distribution, or use of this software is strictly prohibited without explicit written permission from Orcapus.

---

## Contact

**Orcapus**

- **Website**: [www.orcapus.com](https://www.orcapus.com)

---

<div align="center">

**Engineering Every Era**

Made with precision and purpose by Orcapus

© 2026 Orcapus - Engineering Every Era

</div>
