"""
Email service for handling contact form submissions.
Saves submissions to Supabase and logs to console.
"""

import logging
from datetime import datetime
from app.core.config import settings
from app.core.supabase_client import get_supabase
from app.models.contact import ContactRequest

logger = logging.getLogger(__name__)


class EmailService:
    """Service for handling email operations."""
    
    @staticmethod
    async def send_contact_email(contact_data: ContactRequest) -> bool:
        """
        Process contact form submission.
        Saves to Supabase database and logs to console.
        
        Args:
            contact_data: Contact form submission data
            
        Returns:
            bool: True if processed successfully
        """
        try:
            # Log the contact form submission
            logger.info("=" * 60)
            logger.info("NEW CONTACT FORM SUBMISSION")
            logger.info("=" * 60)
            logger.info(f"Timestamp: {datetime.utcnow().isoformat()}")
            logger.info(f"From: {contact_data.name} <{contact_data.email}>")
            logger.info(f"To: {settings.contact_email}")
            logger.info(f"Message:\n{contact_data.message}")
            logger.info("=" * 60)
            
            # Save to Supabase
            try:
                supabase = get_supabase()
                
                data = {
                    "name": contact_data.name,
                    "email": contact_data.email,
                    "message": contact_data.message,
                    "status": "new"
                }
                
                response = supabase.table("contact_submissions").insert(data).execute()
                
                logger.info(f"✅ Contact submission saved to Supabase (ID: {response.data[0]['id']})")
                
            except Exception as db_error:
                logger.error(f"Failed to save to Supabase: {str(db_error)}")
                # Don't fail the request if database save fails
                # Still return success since we logged it
            
            # TODO: Send actual email via SMTP if configured
            # if settings.smtp_host:
            #     await send_via_smtp(contact_data)
            
            return True
            
        except Exception as e:
            logger.error(f"Error processing contact email: {str(e)}")
            return False


email_service = EmailService()
