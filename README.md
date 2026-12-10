# Orcapus Website

<div align="center">

![Orcapus Logo](frontend/public/logo.png)

**Engineering Every Era**

A scroll-film website built with React and a three.js particle world, showcasing Orcapus's engineering capabilities and philosophy. A FastAPI service remains as the legacy backend.

[![React](https://img.shields.io/badge/React-18.3.1-61dafb?logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109.0-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776ab?logo=python)](https://www.python.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.21-646cff?logo=vite)](https://vitejs.dev/)
[![three.js](https://img.shields.io/badge/three.js-0.187.0-000000?logo=threedotjs)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-3.15.1-0ae448?logo=greensock)](https://gsap.com/)

[Live Demo](#) • [Documentation](#api-documentation) • [Report Bug](mailto:contact@orcapus.com)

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
  - [Environment Variables](#environment-variables)
  - [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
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

- **Modern Architecture**: Decoupled frontend/backend with RESTful API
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

- **RESTful API** with FastAPI (legacy backend)
- **Form Validation** with Pydantic models (legacy backend)
- **CORS Configuration** for secure cross-origin requests (legacy backend)
- **Responsive Design** with CSS Grid and Flexbox
- **Particle World** with three.js: one particle system that changes shape chapter by chapter
- **Scroll-Scrubbed Story** with GSAP ScrollTrigger and Lenis
- **Contact Form** via Netlify Forms
- **Error Handling** with user-friendly messages
- **Health Check Endpoint** for monitoring (legacy backend)
- **Hot Module Replacement** for rapid development

---

## Technology Stack

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| **Python** | 3.11+ | Runtime environment |
| **FastAPI** | 0.109.0 | High-performance web framework |
| **Pydantic** | 2.5.3 | Data validation and settings |
| **Uvicorn** | 0.27.0 | ASGI server |
| **Supabase** | 2.10.0 | Database and backend services |
| **python-dotenv** | 1.0.0 | Environment variable management |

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
├── backend/                    # FastAPI backend service
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py            # Application entry point
│   │   ├── api/               # API endpoints
│   │   │   ├── __init__.py
│   │   │   └── contact.py     # Contact form endpoint
│   │   ├── core/              # Core configuration
│   │   │   ├── __init__.py
│   │   │   ├── config.py      # App settings
│   │   │   └── supabase_client.py
│   │   ├── models/            # Pydantic models
│   │   │   ├── __init__.py
│   │   │   └── contact.py     # Contact form model
│   │   └── services/          # Business logic
│   │       ├── __init__.py
│   │       └── email_service.py
│   ├── requirements.txt       # Python dependencies
│   ├── .env                   # Environment variables (gitignored)
│   └── venv/                  # Virtual environment (gitignored)
│
├── frontend/                  # React frontend application
│   ├── public/
│   │   ├── logo.png          # Company logo (sampled by the particle world)
│   │   ├── products/
│   │   │   └── synkover/     # SynkOver's real logo assets
│   │   └── _redirects        # Netlify redirects (incl. legacy /api/* proxy)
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

- **Python** `3.11` or higher - [Download Python](https://www.python.org/downloads/)
- **Node.js** `18` or higher - [Download Node.js](https://nodejs.org/)
- **npm** `9+` or **yarn** `1.22+` (comes with Node.js)
- **Git** - [Download Git](https://git-scm.com/downloads)

Verify installations:

```bash
python --version  # Should show 3.11+
node --version    # Should show v18+
npm --version     # Should show 9+
```

### Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/orcapusofficial/orcapus-web.git
cd orcapus-web
```

#### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template (if available)
cp .env.example .env  # Edit with your values
```

#### 3. Frontend Setup

```bash
# Navigate to frontend directory (from root)
cd ../frontend

# Install dependencies
npm install
```

### Environment Variables

#### Backend (.env)

Create a `.env` file in the `backend/` directory:

```env
# Application Settings
APP_ENV=development
DEBUG=true

# Database (Supabase)
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_anon_key

# CORS Settings
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Email Service (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=noreply@orcapus.com
```

#### Frontend

No environment variables required for development. For production, configure API base URL in `vite.config.js`.

### Running the Application

#### Start Backend Server

```bash
cd backend
# Ensure virtual environment is activated
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at:
- **API**: http://localhost:8000
- **Docs**: http://localhost:8000/docs (Swagger UI)
- **Health**: http://localhost:8000/health

#### Start Frontend Server

```bash
cd frontend
npm run dev
```

Frontend will be available at: http://localhost:5173

For phone testing on the same Wi-Fi, run `npm run dev:host` and open `http://<your PC's LAN IP>:5173` on the phone. Add `?fps` to the URL for an FPS overlay.

---

## API Documentation

> **Note:** The contact form now uses Netlify Forms. This backend API is legacy and will be removed once Netlify Forms is confirmed working in production.

### Base URL

- **Development**: `http://localhost:8000`
- **Production**: `https://api.orcapus.com` (configure as needed)

### Endpoints

#### 1. Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-01T00:00:00Z"
}
```

#### 2. Contact Form Submission

```http
POST /contact
```

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "message": "I'd like to discuss a project."
}
```

**Validation Rules:**
- `name`: 2-100 characters, required
- `email`: Valid email format, required
- `message`: 10-2000 characters, required

**Success Response (200):**
```json
{
  "status": "success",
  "message": "Your message has been sent to Orcapus."
}
```

**Error Response (422):**
```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "value is not a valid email address",
      "type": "value_error.email"
    }
  ]
}
```

### Interactive API Docs

Visit `http://localhost:8000/docs` for interactive Swagger UI documentation.

---

## Deployment

### Backend Deployment

#### Option 1: Railway / Render

1. Connect your GitHub repository
2. Set environment variables in dashboard
3. Deploy command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

#### Option 2: Docker

```dockerfile
# Dockerfile (backend)
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./app ./app
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```bash
docker build -t orcapus-backend .
docker run -p 8000:8000 --env-file .env orcapus-backend
```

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

**Python (Backend):**
- Follow PEP 8 guidelines
- Use type hints
- Document functions with docstrings

**JavaScript (Frontend):**
- Use ES6+ features
- Functional components with hooks
- CSS Modules for component styling

### Running Tests

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

### Building for Production

```bash
# Backend - no build needed, runs directly
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Frontend - create optimized build
cd frontend
npm run build       # Creates dist/ folder
npm run preview     # Preview production build locally
```

---

## Troubleshooting

### Common Issues

#### Backend won't start

**Issue**: `ModuleNotFoundError: No module named 'fastapi'`

**Solution**:
```bash
# Ensure virtual environment is activated
cd backend
venv\Scripts\activate  # Windows
pip install -r requirements.txt
```

#### CORS errors in browser

**Issue**: `Access-Control-Allow-Origin` error

**Solution**: Add frontend URL to `ALLOWED_ORIGINS` in `backend/app/core/config.py`:
```python
origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    # Add your production domain
]
```

#### Contact form not submitting

**Issue**: The form shows an error message on submit

**Solution**:
1. Netlify Forms only works on a Netlify deploy; on localhost the form always shows the error message
2. Check that form detection is enabled in the Netlify dashboard and that a form named `contact` is listed under Forms
3. The hidden static form in `frontend/index.html` must have the same fields as the React form in `Contact.jsx`

#### Port already in use

**Issue**: `Address already in use: 8000` or `5173`

**Solution**:
```bash
# Windows - Kill process on port
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:8000 | xargs kill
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
