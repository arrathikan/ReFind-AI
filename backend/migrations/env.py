import os

from alembic import context
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.pool import NullPool

from app.db.base import APP_SCHEMA, MIGRATION_SCHEMA, Base
from app.db.config import parse_postgres_url
from app.models.user import User


def include_name(name: str | None, type_: str, _parents: dict[str, str]) -> bool:
    return type_ != "schema" or name == APP_SCHEMA


target_metadata = Base.metadata
assert User.__table__.metadata is target_metadata
migration_options = {
    "target_metadata": target_metadata,
    "include_schemas": True,
    "include_name": include_name,
    "version_table_schema": MIGRATION_SCHEMA,
}

if context.is_offline_mode():
    context.configure(dialect_name="postgresql", literal_binds=True, **migration_options)
    with context.begin_transaction():
        context.run_migrations()
else:
    try:
        url = parse_postgres_url(os.environ["DATABASE_MIGRATION_URL"])
    except (KeyError, ValueError):
        raise SystemExit(
            "Set DATABASE_MIGRATION_URL to the migration role's PostgreSQL URL."
        ) from None

    engine = create_engine(
        url, poolclass=NullPool, hide_parameters=True, connect_args={"connect_timeout": 5}
    )
    try:
        with engine.connect() as connection:
            context.configure(connection=connection, **migration_options)
            with context.begin_transaction():
                context.run_migrations()
    except OperationalError:
        raise SystemExit(
            "Alembic could not connect to PostgreSQL or finish the transaction."
        ) from None
    finally:
        engine.dispose()
