import random
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.core.security import generate_url_token, sha256_hex
from app.db.models import Invoice, PasswordSetupToken, ProjectRequest, User


def generate_unique_user_code(db: Session, prefix: str = "SFT") -> str:
    year = datetime.now(timezone.utc).year
    for _ in range(30):
        candidate = f"{prefix}-{year}-{random.randint(1000, 9999)}"
        if not db.query(User.id).filter(User.user_code == candidate).first():
            return candidate
    return f"{prefix}-{year}-{int(datetime.now().timestamp()) % 1000000}"


def generate_unique_order_code(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    for _ in range(30):
        candidate = f"ORD-{year}-{random.randint(10000, 99999)}"
        if not db.query(ProjectRequest.id).filter(ProjectRequest.order_code == candidate).first():
            return candidate
    return f"ORD-{year}-{int(datetime.now().timestamp()) % 1000000}"


def generate_unique_invoice_number(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    for _ in range(30):
        candidate = f"INV-SFT-{year}-{random.randint(10000, 99999)}"
        if not db.query(Invoice.id).filter(Invoice.invoice_number == candidate).first():
            return candidate
    return f"INV-SFT-{year}-{int(datetime.now().timestamp()) % 1000000}"


def create_password_setup_token(db: Session, user_id: str, hours_valid: int = 72) -> str:
    raw_token = generate_url_token()
    record = PasswordSetupToken(
        user_id=user_id,
        token_hash=sha256_hex(raw_token),
        expires_at=datetime.now(timezone.utc) + timedelta(hours=hours_valid),
    )
    db.add(record)
    db.flush()
    return raw_token
