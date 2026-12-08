import json
import logging
from datetime import UTC, datetime

logger = logging.getLogger("refind")

_LOG_FIELDS = (
    "request_id",
    "method",
    "route",
    "status_code",
    "duration_ms",
    "exception_type",
)


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "timestamp": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "event": record.getMessage(),
        }
        entry.update({key: record.__dict__[key] for key in _LOG_FIELDS if key in record.__dict__})
        return json.dumps(entry, separators=(",", ":"))


def configure_logging(level: str) -> None:
    logger.setLevel(level)
    logger.propagate = False
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(JsonFormatter())
        logger.addHandler(handler)
