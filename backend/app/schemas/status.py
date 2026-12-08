from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["healthy"] = "healthy"


class StatusResponse(BaseModel):
    name: str
    version: str
    status: Literal["running"] = "running"


class ReadinessResponse(BaseModel):
    status: Literal["ready", "unavailable"]
