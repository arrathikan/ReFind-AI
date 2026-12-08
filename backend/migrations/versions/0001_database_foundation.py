"""Verify the privileged database bootstrap before creating business tables."""

from alembic import op

revision = "0001_database_foundation"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        DO $migration$
        BEGIN
            IF (
                SELECT count(*)
                FROM pg_catalog.pg_extension
                WHERE extname IN ('postgis', 'vector')
                  AND extnamespace = 'public'::regnamespace
            ) <> 2 THEN
                RAISE EXCEPTION 'Run the database bootstrap to install PostGIS and pgvector';
            END IF;
        END;
        $migration$;
    """)


def downgrade() -> None:
    """Leave shared extensions and schemas installed when reverting the version stamp."""
