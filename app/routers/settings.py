from fastapi import APIRouter
from pydantic import BaseModel
from app.services.mineru_service import get_mineru_service

router = APIRouter(prefix="/api/settings", tags=["settings"])


class APIKeyRequest(BaseModel):
    api_key: str


class APIKeyResponse(BaseModel):
    success: bool
    message: str
    is_configured: bool


@router.post("/mineru/api-key", response_model=APIKeyResponse)
def set_mineru_api_key(request: APIKeyRequest):
    """Set MinerU API key"""
    mineru_service = get_mineru_service()

    if not request.api_key or request.api_key.strip() == "":
        return APIKeyResponse(
            success=False,
            message="API key cannot be empty",
            is_configured=False
        )

    mineru_service.set_api_key(request.api_key.strip())

    return APIKeyResponse(
        success=True,
        message="MinerU API key configured successfully",
        is_configured=True
    )


@router.get("/mineru/status", response_model=APIKeyResponse)
def get_mineru_status():
    """Get MinerU configuration status"""
    mineru_service = get_mineru_service()
    is_configured = mineru_service.is_configured()

    return APIKeyResponse(
        success=True,
        message="MinerU is configured" if is_configured else "MinerU API key not set",
        is_configured=is_configured
    )


@router.delete("/mineru/api-key", response_model=APIKeyResponse)
def clear_mineru_api_key():
    """Clear MinerU API key"""
    mineru_service = get_mineru_service()
    mineru_service.set_api_key("")

    return APIKeyResponse(
        success=True,
        message="MinerU API key cleared",
        is_configured=False
    )
