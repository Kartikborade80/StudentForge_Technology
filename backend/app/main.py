from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import logger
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
    allow_methods=["*"],
    allow_headers=["*"],
)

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
