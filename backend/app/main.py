from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import logger
from app.core.security import CSRF_COOKIE_NAME, SESSION_COOKIE_NAME
from app.db.seed import ensure_tables_and_seed

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.validate_database_policy()
    logger.info(
        "Starting %s (env=%s, db=%s)",
        settings.APP_NAME,
        settings.APP_ENV,
        "postgresql" if settings.is_postgres else "sqlite-test",
    )
    ensure_tables_and_seed()
    yield
    logger.info("Shutting down %s", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "Production REST API for StudentForge Technology — managing academic project "
        "submissions, JWT authentication, RBAC, invoices, document storage, Gmail SMTP "
        "notifications, student/team workspaces, and corporate CMS."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token", "Accept"],
)


@app.middleware("http")
async def security_and_csrf_middleware(request: Request, call_next):
    # CSRF protection on state-changing requests authenticated solely via HttpOnly cookie
    # (Skip pre-auth / public submission endpoints that do not use session cookies)
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):
        prefix = settings.API_V1_PREFIX
        csrf_exempt = {
            f"{prefix}/auth/login",
            f"{prefix}/auth/admin-login",
            f"{prefix}/auth/admin-mfa/verify",
            f"{prefix}/auth/admin-mfa/email-otp",
            f"{prefix}/auth/setup-password",
            f"{prefix}/auth/request-reset",
            f"{prefix}/auth/logout",
            f"{prefix}/projects/submit",
            f"{prefix}/public/contact",
        }
        has_cookie_session = bool(request.cookies.get(SESSION_COOKIE_NAME))
        has_bearer = (request.headers.get("authorization") or "").lower().startswith("bearer ")
        if request.url.path not in csrf_exempt and has_cookie_session and not has_bearer:
            origin = (request.headers.get("origin") or "").rstrip("/")
            if origin and origin not in settings.cors_origins:
                return JSONResponse({"detail": "Origin rejected by CSRF policy."}, status_code=403)
            csrf_cookie = request.cookies.get(CSRF_COOKIE_NAME)
            csrf_header = request.headers.get("x-csrf-token")
            if not csrf_cookie or not csrf_header or csrf_cookie != csrf_header:
                return JSONResponse({"detail": "Missing or invalid CSRF token."}, status_code=403)

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if settings.APP_ENV == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    if request.url.path.startswith(f"{settings.API_V1_PREFIX}/auth") or request.url.path.startswith(
        f"{settings.API_V1_PREFIX}/admin"
    ):
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Robots-Tag"] = "noindex, nofollow, noarchive"
    return response

register_exception_handlers(app)
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "database_driver": "postgresql" if settings.is_postgres else "sqlite-test",
        "supabase_storage": settings.supabase_key_mode if settings.SUPABASE_URL else "local",
    }
