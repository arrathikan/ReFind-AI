from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.exceptions import INTERNAL_ERROR_MESSAGE, error_response
from app.core.logging import logger


class UnhandledErrorMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        response_started = False

        async def track_response(message: Message) -> None:
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, receive, track_response)
        except Exception as error:
            request_id = scope["state"]["request_id"]
            logger.error(
                "request_failed",
                extra={"request_id": request_id, "exception_type": type(error).__name__},
            )
            if response_started:
                raise RuntimeError("Unhandled error after response started") from None
            response = error_response(request_id, 500, "internal_error", INTERNAL_ERROR_MESSAGE)
            await response(scope, receive, send)
