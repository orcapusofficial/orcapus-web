"""
Contact API endpoints.
Handles contact form submissions.
"""

from fastapi import APIRouter, HTTPException, status
from app.models.contact import ContactRequest, ContactResponse
from app.services.email_service import email_service
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post(
    "/contact",
    response_model=ContactResponse,
    status_code=status.HTTP_200_OK,
    summary="Submit contact form",
    description="Submit a contact form message to Orcapus"
)
async def submit_contact(contact: ContactRequest) -> ContactResponse:
    """
    Process contact form submission.
    
    Args:
        contact: Contact form data (name, email, message)
        
    Returns:
        ContactResponse: Success message
        
    Raises:
        HTTPException: If email processing fails
    """
    try:
        # Send email through email service
        success = await email_service.send_contact_email(contact)
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to process your message. Please try again later."
            )
        
        return ContactResponse(
            status="success",
            message="Your message has been sent to Orcapus."
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in contact endpoint: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred. Please try again later."
        )
