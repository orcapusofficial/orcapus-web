"""
Configuration settings for the Orcapus backend.
Centralized configuration management with environment variable support.
"""

from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings and configuration."""
    
    # Application
    app_name: str = "Orcapus Backend"
    app_version: str = "1.0.0"
    
    # CORS
    cors_origins: list = [
        "http://localhost:5173",  # Vite default
        "http://localhost:3000",  # Alternative port
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000"
    ]
    
    # Supabase
    supabase_url: Optional[str] = None
    supabase_key: Optional[str] = None
    
    # Email Configuration
    smtp_host: Optional[str] = None
    smtp_port: int = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    contact_email: str = "contact@orcapus.com"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
