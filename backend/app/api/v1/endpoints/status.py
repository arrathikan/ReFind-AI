from fastapi import APIRouter, Request

from app.core.config import Settings
from app.schemas.status import StatusResponse

router = APIRouter(tags=["status"])


@router.get("/status")
async def status(request: Request) -> StatusResponse:
    settings: Settings = request.app.state.settings
    return StatusResponse(name=settings.app_name, version=settings.app_version)
