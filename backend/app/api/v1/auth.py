import secrets
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    CSRF_COOKIE_NAME,
    SESSION_COOKIE_NAME,
    create_access_token,
    create_mfa_challenge_token,
    decode_access_token,
    get_current_user,
    hash_password,
    sha256_hex,
    verify_mfa_challenge_token,
    verify_password,
)
from app.db.models import AuditLog, AuthRateLimit, PasswordSetupToken, User
from app.db.session import get_db
from app.schemas.schemas import (
    AdminMfaEmailOtpBody,
    AdminMfaVerifyBody,
    LoginRequest,
    ResetRequestBody,
    SetupPasswordRequest,
)
from app.services.auth_service import create_password_setup_token
from app.services.email_service import (
    send_admin_mfa_code_email,
    send_password_reset_email,
)
from app.services.mfa_service import (
    build_otpauth_uri,
    generate_email_otp,
    generate_totp_secret,
    verify_totp_code,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()


def _client_ip(request: Request) -> str:
    xff = request.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def _enforce_rate_limit(db: Session, keys: list[str]) -> None:
    now = datetime.now(timezone.utc)
    for key in keys:
        rec = db.query(AuthRateLimit).filter(AuthRateLimit.key == key).first()
        if rec and rec.locked_until:
            locked_until = _utc(rec.locked_until)
            if locked_until and locked_until > now:
                raise HTTPException(
                    status_code=429,
                    detail="Too many failed authentication attempts. Please try again later.",
                )


def _record_auth_failure(db: Session, keys: list[str]) -> None:
    now = datetime.now(timezone.utc)
    window_cutoff = now - timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
    for key in keys:
        rec = db.query(AuthRateLimit).filter(AuthRateLimit.key == key).first()
        if not rec:
            rec = AuthRateLimit(key=key, attempts=1, window_started_at=now)
            db.add(rec)
        else:
            started = _utc(rec.window_started_at) or now
            if started < window_cutoff:
                rec.attempts = 1
                rec.window_started_at = now
                rec.locked_until = None
            else:
                rec.attempts += 1
            if rec.attempts >= settings.MAX_FAILED_LOGIN_ATTEMPTS:
                rec.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)


def _clear_rate_limit(db: Session, keys: list[str]) -> None:
    for key in keys:
        rec = db.query(AuthRateLimit).filter(AuthRateLimit.key == key).first()
        if rec:
            db.delete(rec)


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
        "mfa_enabled": user.mfa_enabled,
        "password_set_at": user.password_set_at.isoformat() if user.password_set_at else None,
    }


def _set_auth_cookies(response: Response, token: str, role: str) -> None:
    is_prod = settings.APP_ENV == "production"
    samesite = "none" if is_prod else "lax"
    max_age = (
        settings.ADMIN_TOKEN_EXPIRE_MINUTES * 60
        if role == "ADMIN"
        else settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    csrf_token = secrets.token_urlsafe(24)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite=samesite,
        secure=is_prod,
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        samesite=samesite,
        secure=is_prod,
        max_age=max_age,
        path="/",
    )


@router.post("/login")
def student_login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    ident = payload.identifier.strip()
    ip = _client_ip(request)
    rate_keys = [f"student:ip:{ip}", f"student:id:{ident.lower()}"]
    _enforce_rate_limit(db, rate_keys)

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
        _record_auth_failure(db, rate_keys)
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid login credentials.")

    if user.role == "ADMIN":
        _record_auth_failure(db, rate_keys)
        db.commit()
        raise HTTPException(status_code=403, detail="Invalid portal for this account type.")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account is currently suspended.")

    if not user.password_hash:
        raise HTTPException(
            status_code=403,
            detail="Password setup is pending. Check your email or request a new setup link.",
        )

    if not verify_password(payload.password, user.password_hash):
        _record_auth_failure(db, rate_keys)
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid login credentials.")

    _clear_rate_limit(db, rate_keys)
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = create_access_token(
        user.id,
        user.role,
        user.user_code,
        user.email,
        token_version=user.token_version,
    )
    _set_auth_cookies(response, token, user.role)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/admin-login")
def admin_login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    ident = payload.identifier.strip()
    ip = _client_ip(request)
    rate_keys = [f"admin:ip:{ip}", f"admin:id:{ident.lower()}"]
    _enforce_rate_limit(db, rate_keys)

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
        _record_auth_failure(db, rate_keys)
        db.add(
            AuditLog(
                actor_email=ident.lower(),
                action="ADMIN_LOGIN_FAILED",
                resource_type="auth",
                details={"ip": ip, "reason": "invalid_identifier_or_inactive"},
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid administrator credentials.")

    now = datetime.now(timezone.utc)
    user_lock = _utc(user.locked_until)
    if user_lock and user_lock > now:
        raise HTTPException(
            status_code=429,
            detail="Too many failed administrator attempts. Account temporarily locked.",
        )

    if not verify_password(payload.password, user.password_hash):
        _record_auth_failure(db, rate_keys)
        user.failed_login_attempts += 1
        if user.failed_login_attempts >= settings.MAX_FAILED_LOGIN_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
        db.add(
            AuditLog(
                actor_user_id=user.id,
                actor_email=user.email,
                action="ADMIN_LOGIN_FAILED",
                resource_type="auth",
                details={"ip": ip, "failed_attempts": user.failed_login_attempts},
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid administrator credentials.")

    mfa_setup_required = not bool(user.mfa_enabled and user.mfa_secret)
    if not user.mfa_secret:
        user.mfa_secret = generate_totp_secret()

    challenge_token = create_mfa_challenge_token(user.id, user.email)
    db.add(
        AuditLog(
            actor_user_id=user.id,
            actor_email=user.email,
            action="ADMIN_PASSWORD_VERIFIED_MFA_PENDING",
            resource_type="auth",
            details={"ip": ip, "mfa_setup_required": mfa_setup_required},
        )
    )
    db.commit()

    masked_email = (
        f"{user.email[:2]}***@{user.email.split('@')[1]}" if "@" in user.email else user.email
    )
    res: dict = {
        "mfa_required": True,
        "mfa_setup_required": mfa_setup_required,
        "challenge_token": challenge_token,
        "email_masked": masked_email,
    }
    if mfa_setup_required and user.mfa_secret:
        res["otpauth_uri"] = build_otpauth_uri(user.mfa_secret, user.email)
        res["manual_secret"] = user.mfa_secret
    return res


@router.post("/admin-mfa/email-otp")
def request_admin_email_otp(
    payload: AdminMfaEmailOtpBody,
    request: Request,
    db: Session = Depends(get_db),
):
    challenge = verify_mfa_challenge_token(payload.challenge_token)
    user = db.query(User).filter(User.id == challenge["sub"], User.role == "ADMIN").first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid administrator credentials.")

    code = generate_email_otp()
    user.mfa_email_code_hash = sha256_hex(code)
    user.mfa_email_code_expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
    email_log = send_admin_mfa_code_email(
        db,
        to_email=user.email,
        full_name=user.full_name,
        code=code,
    )
    db.add(
        AuditLog(
            actor_user_id=user.id,
            actor_email=user.email,
            action="ADMIN_MFA_EMAIL_OTP_SENT",
            resource_type="auth",
            details={"ip": _client_ip(request), "status": email_log.status},
        )
    )
    db.commit()
    return {
        "success": True,
        "email_status": email_log.status,
        "message": (
            "A 6-digit MFA code was emailed to your administrator address."
            if email_log.status == "SENT_SMTP"
            else "Email delivery unavailable from this network; use your Authenticator App TOTP code."
        ),
    }


@router.post("/admin-mfa/verify")
def verify_admin_mfa(
    payload: AdminMfaVerifyBody,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    ip = _client_ip(request)
    challenge = verify_mfa_challenge_token(payload.challenge_token)
    user = db.query(User).filter(User.id == challenge["sub"], User.role == "ADMIN").first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid administrator credentials.")

    rate_keys = [f"admin_mfa:ip:{ip}", f"admin_mfa:uid:{user.id}"]
    _enforce_rate_limit(db, rate_keys)

    code = payload.code.strip()
    now = datetime.now(timezone.utc)

    totp_ok = bool(user.mfa_secret and verify_totp_code(user.mfa_secret, code))
    email_otp_ok = False
    if user.mfa_email_code_hash and user.mfa_email_code_expires_at:
        exp = _utc(user.mfa_email_code_expires_at)
        if exp and exp >= now and sha256_hex(code) == user.mfa_email_code_hash:
            email_otp_ok = True

    if not totp_ok and not email_otp_ok:
        _record_auth_failure(db, rate_keys)
        db.add(
            AuditLog(
                actor_user_id=user.id,
                actor_email=user.email,
                action="ADMIN_MFA_FAILED",
                resource_type="auth",
                details={"ip": ip},
            )
        )
        db.commit()
        raise HTTPException(status_code=401, detail="Invalid or expired MFA verification code.")

    _clear_rate_limit(db, rate_keys + [f"admin:ip:{ip}", f"admin:id:{user.email}", f"admin:id:{user.user_code.lower()}"])
    user.mfa_enabled = True
    user.mfa_email_code_hash = None
    user.mfa_email_code_expires_at = None
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now

    token = create_access_token(
        user.id,
        user.role,
        user.user_code,
        user.email,
        token_version=user.token_version,
    )
    _set_auth_cookies(response, token, user.role)
    db.add(
        AuditLog(
            actor_user_id=user.id,
            actor_email=user.email,
            action="ADMIN_MFA_LOGIN_SUCCESS",
            resource_type="auth",
            details={"ip": ip, "method": "TOTP" if totp_ok else "EMAIL_OTP"},
        )
    )
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    auth_hdr = request.headers.get("authorization") or ""
    raw_token = (
        auth_hdr[7:].strip()
        if auth_hdr.lower().startswith("bearer ")
        else request.cookies.get(SESSION_COOKIE_NAME)
    )
    if raw_token:
        try:
            payload = decode_access_token(raw_token)
            uid = payload.get("sub")
            if uid:
                user = db.query(User).filter(User.id == uid).first()
                if user:
                    user.token_version += 1
                    if user.role == "ADMIN":
                        db.add(
                            AuditLog(
                                actor_user_id=user.id,
                                actor_email=user.email,
                                action="ADMIN_LOGOUT",
                                resource_type="auth",
                                details={"ip": _client_ip(request)},
                            )
                        )
                    db.commit()
        except HTTPException:
            pass

    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    response.delete_cookie(key=CSRF_COOKIE_NAME, path="/")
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
    expires_at = _utc(rec.expires_at) if rec else now
    if not rec or rec.used_at is not None or (expires_at and expires_at < now):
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
    expires_at = _utc(rec.expires_at) if rec else now
    if not rec or rec.used_at is not None or (expires_at and expires_at < now):
        raise HTTPException(status_code=400, detail="This password setup link is invalid or expired.")

    user = rec.user
    if user.role == "ADMIN":
        raise HTTPException(status_code=403, detail="Administrator passwords cannot be reset via public setup tokens.")

    user.password_hash = hash_password(payload.password)
    user.password_set_at = now
    user.is_active = True
    user.last_login_at = now
    user.token_version += 1
    rec.used_at = now
    db.commit()

    access_token = create_access_token(
        user.id,
        user.role,
        user.user_code,
        user.email,
        token_version=user.token_version,
    )
    _set_auth_cookies(response, access_token, user.role)
    return {
        "success": True,
        "access_token": access_token,
        "role": user.role,
        "user_code": user.user_code,
        "user": _serialize_user(user),
    }


@router.post("/request-reset")
def request_password_reset(
    payload: ResetRequestBody,
    request: Request,
    db: Session = Depends(get_db),
):
    ident = payload.identifier.strip()
    admin_check = (
        db.query(User)
        .filter(
            User.role == "ADMIN",
            or_(User.email == ident.lower(), User.user_code == ident.upper()),
        )
        .first()
    )
    if admin_check:
        db.add(
            AuditLog(
                actor_user_id=admin_check.id,
                actor_email=admin_check.email,
                action="BLOCKED_ADMIN_PUBLIC_RESET_ATTEMPT",
                resource_type="auth",
                details={"ip": _client_ip(request)},
            )
        )
        db.commit()
        return {
            "success": True,
            "message": "If an eligible student account exists, a password setup link has been dispatched.",
        }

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
            "message": "If an eligible student account exists, a password setup link has been dispatched.",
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
