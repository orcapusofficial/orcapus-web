# Orcapus Backend

> **Deprecated for the contact form.** The site's contact form now uses Netlify Forms (form `contact`; see the [root README](../README.md#contact-form)). This backend and the `/api/*` proxy will be removed once Netlify Forms is confirmed working in production. Until then, nothing here is deleted.

FastAPI backend service for the Orcapus website.

## Features

- Health check endpoint
- Contact form API with validation
- CORS enabled for frontend integration
- Structured logging
- Email service (currently logging to console)

## Setup

1. Create and activate virtual environment:
```bash
python -m venv venv
venv\Scripts\activate  # Windows
source venv/bin/activate  # macOS/Linux
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run development server:
```bash
python -m uvicorn app.main:app --reload
```

## API Documentation

Interactive API documentation available at:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Endpoints

### GET /health
Returns service status.

### POST /contact
Submit contact form.

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "message": "Your message here"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Your message has been sent to Orcapus."
}
```

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app
│   ├── api/
│   │   └── contact.py       # Contact endpoints
│   ├── models/
│   │   └── contact.py       # Pydantic models
│   ├── services/
│   │   └── email_service.py # Email service
│   └── core/
│       └── config.py        # Configuration
└── requirements.txt
```

## Configuration

Environment variables (optional):
- `SMTP_HOST` - SMTP server
- `SMTP_PORT` - SMTP port (default: 587)
- `SMTP_USER` - SMTP username
- `SMTP_PASSWORD` - SMTP password
- `CONTACT_EMAIL` - Contact email (default: contact@orcapus.com)
