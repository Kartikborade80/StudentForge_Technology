"""security mfa and founder portfolio

Revision ID: a8d3c91f20e4
Revises: 45bb66c6be5b
Create Date: 2026-12-07 00:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a8d3c91f20e4"
down_revision: Union[str, Sequence[str], None] = "45bb66c6be5b"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("mfa_enabled", sa.Boolean(), nullable=False, server_default=sa.text("false")))
    op.add_column("users", sa.Column("mfa_secret", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("mfa_email_code_hash", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("mfa_email_code_expires_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("failed_login_attempts", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("locked_until", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("token_version", sa.Integer(), nullable=False, server_default="1"))

    op.add_column("site_settings", sa.Column("founder_portfolio", sa.Text(), nullable=False, server_default=""))

    op.create_table(
        "auth_rate_limits",
        sa.Column("key", sa.String(length=255), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("window_started_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("locked_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.PrimaryKeyConstraint("key"),
    )


def downgrade() -> None:
    op.drop_table("auth_rate_limits")
    op.drop_column("site_settings", "founder_portfolio")
    op.drop_column("users", "token_version")
    op.drop_column("users", "locked_until")
    op.drop_column("users", "failed_login_attempts")
    op.drop_column("users", "mfa_email_code_expires_at")
    op.drop_column("users", "mfa_email_code_hash")
    op.drop_column("users", "mfa_secret")
    op.drop_column("users", "mfa_enabled")
