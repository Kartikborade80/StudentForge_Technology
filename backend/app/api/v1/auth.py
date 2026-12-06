from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    SESSION_COOKIE_NAME,
    create_access_token,
    get_current_user,
    hash_password,
    sha256_hex,
    verify_password,
)
from app.db.models import PasswordSetupToken, User
from app.db.session import get_db
from app.schemas.schemas import (
    LoginRequest,
    ResetRequestBody,
    SetupPasswordRequest,
)
from app.services.auth_service import create_password_setup_token
from app.services.email_service import send_password_reset_email

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "user_code": user.user_code,
        "email": user.email,
        "role": user.role,
        "full_name": user.full_name,
        "phone": user.phone,
        "college": user.college,
        "degree_program": user.degree_program,
        "semester": user.semester,
        "is_active": user.is_active,
        "password_set_at": user.password_set_at.isoformat() if user.password_set_at else None,
    }


def _set_auth_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.APP_ENV == "production",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )


@router.post("/login")
def student_login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(
            or_(
                User.email == ident.lower(),
                User.user_code == ident.upper(),
            )
        )
        .first()
    )
    if not user:
        raise HTTPException(status_code=401, detail="No account found with that User ID or Email.")

    if user.role == "ADMIN":
        raise HTTPException(
            status_code=403,
            detail="Administrator accounts must sign in through the dedicated Admin Portal (/admin/login).",
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account is currently suspended.")

    if not user.password_hash:
        raise HTTPException(
            status_code=403,
            detail="Password setup is pending. Use the setup link sent to your email or request a new one.",
        )

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid password. Please try again.")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = create_access_token(user.id, user.role, user.user_code, user.email)
    _set_auth_cookie(response, token)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/admin-login")
def admin_login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(
            User.role == "ADMIN",
            or_(
                User.email == ident.lower(),
                User.user_code == ident.upper(),
            ),
        )
        .first()
    )
    if not user or not user.password_hash or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid administrator credentials.")

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid administrator credentials.")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = create_access_token(user.id, user.role, user.user_code, user.email)
    _set_auth_cookie(response, token)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"success": True}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"user": _serialize_user(current_user)}


@router.get("/setup-password")
def verify_setup_token(token: str, db: Session = Depends(get_db)):
    rec = (
        db.query(PasswordSetupToken)
        .filter(PasswordSetupToken.token_hash == sha256_hex(token.strip()))
        .first()
    )
    now = datetime.now(timezone.utc)
    expires_at = (
        rec.expires_at
        if rec and rec.expires_at.tzinfo is not None
        else (rec.expires_at.replace(tzinfo=timezone.utc) if rec else now)
    )
    if not rec or rec.used_at is not None or expires_at < now:
        raise HTTPException(status_code=400, detail="This password setup link is invalid or expired.")

    return {
        "valid": True,
        "user": {
            "user_code": rec.user.user_code,
            "full_name": rec.user.full_name,
            "email": rec.user.email,
            "role": rec.user.role,
            "college": rec.user.college,
        },
    }


@router.post("/setup-password")
def complete_setup_password(
    payload: SetupPasswordRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    rec = (
        db.query(PasswordSetupToken)
        .filter(PasswordSetupToken.token_hash == sha256_hex(payload.token.strip()))
        .first()
    )
    now = datetime.now(timezone.utc)
    expires_at = (
        rec.expires_at
        if rec and rec.expires_at.tzinfo is not None
        else (rec.expires_at.replace(tzinfo=timezone.utc) if rec else now)
    )
    if not rec or rec.used_at is not None or expires_at < now:
        raise HTTPException(status_code=400, detail="This password setup link is invalid or expired.")

    user = rec.user
    user.password_hash = hash_password(payload.password)
    user.password_set_at = now
    user.is_active = True
    user.last_login_at = now
    rec.used_at = now
    db.commit()

    access_token = create_access_token(user.id, user.role, user.user_code, user.email)
    _set_auth_cookie(response, access_token)
    return {
        "success": True,
        "access_token": access_token,
        "role": user.role,
        "user_code": user.user_code,
        "user": _serialize_user(user),
    }


@router.post("/request-reset")
def request_password_reset(payload: ResetRequestBody, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = (
        db.query(User)
        .filter(
            User.role.in_(["STUDENT", "TEAM_MEMBER", "DEVELOPER"]),
            or_(
                User.email == ident.lower(),
                User.user_code == ident.upper(),
            ),
        )
        .first()
    )
    if not user:
        return {
            "success": True,
            "message": "If a matching account exists, a password setup link has been dispatched.",
        }

    raw_token = create_password_setup_token(db, user.id)
    email_log = send_password_reset_email(
        db,
        to_email=user.email,
        full_name=user.full_name,
        user_code=user.user_code,
        setup_token=raw_token,
    )
    db.commit()

    return {
        "success": True,
        "message": "Password setup link has been sent to your registered email address.",
        "email_preview": (
            {
                "to_email": email_log.to_email,
                "user_code": email_log.user_code,
                "setup_link": email_log.setup_link,
                "status": email_log.status,
            }
            if email_log.status != "SENT_SMTP"
            else None
        ),
    }
