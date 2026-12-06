from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "StudentForge Technology API"
    APP_ENV: str = "production"  # production | development | test
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"
    FRONTEND_URL: str = "http://localhost:3000"
    ADMIN_PORTAL_URL: str = "https://studentforge-admin.vercel.app"
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000,https://studentforge-technology.vercel.app,https://studentforge-admin.vercel.app"

    # JWT Security
    JWT_SECRET_KEY: str = "change-me-in-production-to-a-256-bit-random-secret"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days for student/team sessions
    ADMIN_TOKEN_EXPIRE_MINUTES: int = 120    # 2 hours strict expiration for admin portal sessions
    MAX_FAILED_LOGIN_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15

    # Database (Supabase PostgreSQL required in production/development; SQLite allowed only when APP_ENV=test)
    DATABASE_URL: str = ""

    # Optional Supabase Storage / API Keys (Fresh Project)
    # Supports both new Supabase keys (sb_publishable_... / sb_secret_...) and legacy JWT keys
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_PUBLISHABLE_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_SECRET_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "project-documents"

    # Gmail SMTP
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USE_TLS: bool = True
    SMTP_USER: str = ""
    SMTP_PASS: str = ""
    SMTP_FROM_NAME: str = "StudentForge Technology"
    SMTP_FROM_EMAIL: str = "kartikborade2006@gmail.com"
    SMTP_ENABLED: bool = True

    # Uploads
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 25

    # Initial Admin Seed
    SEED_ADMIN_EMAIL: str = "admin@studentforgetech.com"
    SEED_ADMIN_PASSWORD: str = "Admin@Forge2026"

    @property
    def cors_origins(self) -> List[str]:
        origins: List[str] = []
        for raw in [self.ALLOWED_ORIGINS, self.FRONTEND_URL, self.ADMIN_PORTAL_URL]:
            for item in (raw or "").split(","):
                cleaned = item.strip().rstrip("/")
                if cleaned and cleaned != "*" and cleaned not in origins:
                    origins.append(cleaned)
        return origins

    @property
    def normalized_database_url(self) -> str:
        url = (self.DATABASE_URL or "").strip()
        if not url:
            return ""
        if url.startswith("postgres://"):
            url = "postgresql+psycopg://" + url[len("postgres://") :]
        elif url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://") :]

        if "supabase.co" in url and "sslmode=" not in url:
            sep = "&" if "?" in url else "?"
            url = f"{url}{sep}sslmode=require"
        return url

    @staticmethod
    def _clean_key(raw: str) -> str:
        val = (raw or "").strip()
        if not val or val.startswith("<") or "your-" in val or "YOUR_" in val:
            return ""
        return val

    @property
    def supabase_public_key(self) -> str:
        return self._clean_key(self.SUPABASE_PUBLISHABLE_KEY) or self._clean_key(self.SUPABASE_ANON_KEY)

    @property
    def supabase_secret_key(self) -> str:
        return self._clean_key(self.SUPABASE_SECRET_KEY) or self._clean_key(self.SUPABASE_SERVICE_ROLE_KEY)

    @property
    def supabase_key_mode(self) -> str:
        sec = self.supabase_secret_key
        pub = self.supabase_public_key
        if sec.startswith("sb_secret_") or pub.startswith("sb_publishable_"):
            return "publishable_secret"
        if sec or pub:
            return "legacy_jwt"
        return "unconfigured"

    @property
    def is_postgres(self) -> bool:
        return self.normalized_database_url.startswith("postgresql")

    def validate_database_policy(self) -> str:
        url = self.normalized_database_url
        if not url:
            raise RuntimeError(
                "DATABASE_URL is not configured. Set your new Supabase PostgreSQL connection string in backend/.env."
            )
        if self.APP_ENV != "test" and url.startswith("sqlite"):
            raise RuntimeError(
                "SQLite is strictly restricted to isolated testing (APP_ENV=test). "
                "Configure a Supabase PostgreSQL DATABASE_URL for development/production."
            )
        return url


@lru_cache()
def get_settings() -> Settings:
    return Settings()
