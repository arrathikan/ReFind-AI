"""Add application profiles keyed to verified identities."""

import sqlalchemy as sa
from alembic import op

revision = "0002_user_profiles"
down_revision = "0001_database_foundation"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("identity_issuer", sa.String(512), nullable=False),
        sa.Column("identity_subject", sa.String(255), nullable=False),
        sa.Column("display_name", sa.String(120), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="active"),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.UniqueConstraint("identity_issuer", "identity_subject", name="uq_users_identity"),
        sa.CheckConstraint("status IN ('active', 'suspended', 'disabled')", name="ck_users_status"),
        schema="refind",
    )
    op.execute("GRANT SELECT ON refind.users TO refind_app")
    op.execute(
        "GRANT INSERT (id, identity_issuer, identity_subject, display_name) ON refind.users TO refind_app"
    )
    op.execute("GRANT UPDATE (display_name, updated_at) ON refind.users TO refind_app")


def downgrade() -> None:
    op.drop_table("users", schema="refind")
