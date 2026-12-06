import os
import re
import uuid
from pathlib import Path
from typing import Dict, Optional, Tuple

import httpx
from fastapi import HTTPException, UploadFile

from app.core.config import Settings, get_settings
from app.core.logging import logger

settings = get_settings()


def build_supabase_headers(
    content_type: Optional[str] = None,
    cfg: Optional[Settings] = None,
) -> Dict[str, str]:
    """
    Build auth headers for Supabase REST/Storage APIs.
    New `sb_secret_...` / `sb_publishable_...` keys are NOT JWTs and must be sent on the
    `apikey` header only (sending them in `Authorization: Bearer` triggers `Invalid JWT`).
    Legacy `service_role` JWT keys require both `apikey` and `Authorization: Bearer`.
    """
    active = cfg or settings
    key = active.supabase_secret_key
    if not key:
        return {}

    headers: Dict[str, str] = {"apikey": key}
    if not key.startswith("sb_"):
        headers["Authorization"] = f"Bearer {key}"
    if content_type:
        headers["Content-Type"] = content_type
    return headers

ALLOWED_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".ppt", ".pptx",
    ".txt", ".md", ".csv", ".json", ".zip",
    ".png", ".jpg", ".jpeg", ".webp", ".sql",
}


def sanitize_filename(filename: str) -> str:
    base = os.path.basename(filename or "document.pdf")
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned or "document.bin"


def ensure_upload_dir() -> Path:
    root = Path(settings.UPLOAD_DIR)
    root.mkdir(parents=True, exist_ok=True)
    return root


async def store_project_file(
    project_id: str,
    upload: UploadFile,
) -> Tuple[str, str, str, int, str]:
    """Saves an uploaded document safely to Supabase Storage (if configured) or local storage."""
    clean_name = sanitize_filename(upload.filename or "file.bin")
    ext = Path(clean_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    content = await upload.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    unique_name = f"{uuid.uuid4().hex}_{clean_name}"
    relative_path = f"{project_id}/{unique_name}"
    mime_type = upload.content_type or "application/octet-stream"

    # Try Supabase Storage first if Supabase URL & secret/service-role key are configured
    supa_headers = build_supabase_headers(content_type=mime_type)
    if settings.SUPABASE_URL and supa_headers:
        try:
            bucket = settings.SUPABASE_STORAGE_BUCKET
            storage_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket}/{relative_path}"
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.post(
                    storage_url,
                    headers=supa_headers,
                    content=content,
                )
            if resp.status_code in (200, 201):
                return (clean_name, mime_type, relative_path, len(content), "SUPABASE_STORAGE")
            logger.warning("Supabase Storage upload returned HTTP %s; falling back to local disk.", resp.status_code)
        except Exception as exc:
            logger.warning("Supabase Storage unavailable (%s); storing locally.", exc)

    # Local persistent disk fallback
    root = ensure_upload_dir()
    target_dir = root / project_id
    target_dir.mkdir(parents=True, exist_ok=True)
    target_file = target_dir / unique_name
    target_file.write_bytes(content)

    return (clean_name, mime_type, relative_path, len(content), "LOCAL")


async def read_stored_file(storage_backend: str, storage_path: str) -> bytes:
    supa_headers = build_supabase_headers()
    if storage_backend == "SUPABASE_STORAGE" and settings.SUPABASE_URL and supa_headers:
        bucket = settings.SUPABASE_STORAGE_BUCKET
        storage_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket}/{storage_path}"
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.get(
                storage_url,
                headers=supa_headers,
            )
            if resp.status_code == 200:
                return resp.content

    file_path = ensure_upload_dir() / storage_path
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Stored file not found.")
    return file_path.read_bytes()


def delete_stored_file(storage_backend: str, storage_path: str) -> None:
    if storage_backend == "SUPABASE_STORAGE":
        supa_headers = build_supabase_headers()
        if settings.SUPABASE_URL and supa_headers:
            try:
                bucket = settings.SUPABASE_STORAGE_BUCKET
                storage_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{bucket}/{storage_path}"
                with httpx.Client(timeout=15) as client:
                    client.delete(storage_url, headers=supa_headers)
            except Exception as exc:
                logger.warning("Failed to delete remote Supabase Storage object (%s): %s", storage_path, exc)
        return

    if storage_backend == "LOCAL":
        file_path = ensure_upload_dir() / storage_path
        if file_path.exists():
            file_path.unlink(missing_ok=True)
