"""
Contact form data models.
Defines the schema for contact form requests and responses.
"""

from pydantic import BaseModel, EmailStr, Field


class ContactRequest(BaseModel):
    """Contact form submission model."""
    
    name: str = Field(..., min_length=1, max_length=100, description="Sender's name")
    email: EmailStr = Field(..., description="Sender's email address")
    message: str = Field(..., min_length=10, max_length=2000, description="Message content")
    
    class Config:
        json_schema_extra = {
            "example": {
                "name": "John Doe",
                "email": "john@example.com",
                "message": "I'm interested in learning more about your engineering solutions."
            }
        }


class ContactResponse(BaseModel):
    """Contact form response model."""
    
    status: str = Field(..., description="Response status")
    message: str = Field(..., description="Response message")
    
    class Config:
        json_schema_extra = {
            "example": {
                "status": "success",
                "message": "Your message has been sent to Orcapus."
            }
        }
