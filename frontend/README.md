# Orcapus Frontend

React frontend for the Orcapus website. Built with Vite for fast development.

## Features

- Modern React with hooks
- Dark theme with subtle green accent
- Fully responsive design
- Smooth animations and transitions
- Contact form with backend integration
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

## Build

```bash
npm run build
```

Output will be in the `dist/` directory.

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Hero.jsx/.css
│   │   ├── About.jsx/.css
│   │   ├── Engineering.jsx/.css
│   │   ├── Building.jsx/.css
│   │   ├── Philosophy.jsx/.css
│   │   ├── Contact.jsx/.css
│   │   └── Footer.jsx/.css
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.js
```

## Design System

### Colors
- Background: `#0a0a0a`
- Secondary BG: `#111111`
- Text: `#e8e8e8`
- Secondary Text: `#a0a0a0`
- Accent: `#3d7a5c` (subtle green)

### Typography
- System font stack
- Responsive font sizes with `clamp()`
- Generous line-height for readability

### Spacing
- xs: 0.5rem
- sm: 1rem
- md: 2rem
- lg: 4rem
- xl: 6rem

## Sections

1. **Hero** - Logo, slogan, CTA
2. **About** - Company overview
3. **Engineering** - Capabilities (4 cards)
4. **Building** - Current projects
5. **Philosophy** - Core values
6. **Contact** - Form + email
7. **Footer** - Credits

## API Integration

Contact form submits to `http://localhost:8000/contact`

Update API URL in `Contact.jsx` for production.
