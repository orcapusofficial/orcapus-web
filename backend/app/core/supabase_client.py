"""
Supabase client configuration.
Singleton pattern for Supabase connection.
"""

from supabase import create_client, Client
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)


class SupabaseClient:
    """Singleton Supabase client."""
    
    _instance: Client = None
    
    @classmethod
    def get_client(cls) -> Client:
        """
        Get or create Supabase client instance.
        
        Returns:
            Client: Supabase client instance
            
        Raises:
            ValueError: If Supabase credentials are not configured
        """
        if cls._instance is None:
            if not settings.supabase_url or not settings.supabase_key:
                raise ValueError(
                    "Supabase credentials not configured. "
                    "Please set SUPABASE_URL and SUPABASE_KEY in .env file"
                )
            
            try:
                cls._instance = create_client(
                    supabase_url=settings.supabase_url,
                    supabase_key=settings.supabase_key
                )
                logger.info("Supabase client initialized successfully")
            except Exception as e:
                logger.error(f"Failed to initialize Supabase client: {e}")
                raise
        
        return cls._instance
        
        return cls._instance


def get_supabase() -> Client:
    """Get Supabase client instance."""
    return SupabaseClient.get_client()
