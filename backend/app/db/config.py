from typing import Literal, get_args

from sqlalchemy.engine import URL, make_url
from sqlalchemy.exc import ArgumentError

type SSLMode = Literal["disable", "allow", "prefer", "require", "verify-ca", "verify-full"]
_SSL_MODES = get_args(SSLMode.__value__)


def parse_postgres_url(value: str) -> URL:
    try:
        url = make_url(value)
    except (ArgumentError, ValueError):
        raise ValueError("Use a valid PostgreSQL connection URL.") from None

    if (
        url.drivername not in {"postgresql", "postgresql+psycopg"}
        or not all((url.host, url.username, url.password, url.database))
        or "," in url.host
        or (url.port is not None and not 1 <= url.port <= 65535)
    ):
        raise ValueError("Specify one PostgreSQL host, database, username, and password.")
    if url.query.keys() - {"sslmode", "sslrootcert"}:
        raise ValueError("Only sslmode and sslrootcert are supported URL options.")
    if "sslmode" in url.query and url.query["sslmode"] not in _SSL_MODES:
        raise ValueError("Use a valid SSL mode.")
    if "sslrootcert" in url.query and not isinstance(url.query["sslrootcert"], str):
        raise ValueError("Specify one SSL root certificate in the connection URL.")
    return url.set(drivername="postgresql+psycopg")
