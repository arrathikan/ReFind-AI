from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

APP_SCHEMA = "refind"
MIGRATION_SCHEMA = "refind_meta"


class Base(DeclarativeBase):
    metadata = MetaData(schema=APP_SCHEMA)
