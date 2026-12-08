from collections.abc import Mapping
from http import HTTPStatus

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from starlette.exceptions import HTTPException

INTERNAL_ERROR_MESSAGE = "An unexpected error occurred."


def error_response(
    request_id: str,
    status_code: int,
    code: str,
    message: str,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse(
        content={"error": {"code": code, "message": message, "request_id": request_id}},
        status_code=status_code,
        headers=headers,
    )


async def handle_http_error(request: Request, error: HTTPException) -> Response:
    status_code = error.status_code
    if status_code < 200 or status_code in {204, 205, 304}:
        return Response(status_code=status_code, headers=error.headers)
    try:
        message = HTTPStatus(status_code).phrase
    except ValueError:
        message = "Request failed."
    if status_code >= 500:
        message = INTERNAL_ERROR_MESSAGE
    return error_response(
        request.state.request_id, status_code, f"http_{status_code}", message, error.headers
    )


async def handle_validation_error(request: Request, _error: RequestValidationError) -> JSONResponse:
    return error_response(
        request.state.request_id,
        422,
        "validation_error",
        "The request did not match the expected format.",
    )
