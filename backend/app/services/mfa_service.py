import base64
import hashlib
import hmac
import secrets
import struct
import time
from urllib.parse import quote


def generate_totp_secret(length_bytes: int = 20) -> str:
    """Generate a random RFC 4648 base32 secret compatible with Authenticator apps."""
    return base64.b32encode(secrets.token_bytes(length_bytes)).decode("ascii").rstrip("=")


def generate_totp_code(secret: str, for_time: int | None = None, step_seconds: int = 30, digits: int = 6) -> str:
    """Compute an RFC 6238 TOTP code from a base32 secret."""
    normalized = secret.strip().upper().replace(" ", "")
    padding = (-len(normalized)) % 8
    key = base64.b32decode(normalized + ("=" * padding), casefold=True)
    counter = int((for_time if for_time is not None else time.time()) // step_seconds)
    msg = struct.pack(">Q", counter)
    digest = hmac.new(key, msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code_int = (struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF) % (10**digits)
    return str(code_int).zfill(digits)


def verify_totp_code(secret: str, candidate: str, window: int = 1) -> bool:
    """Verify a 6-digit TOTP code with ±window step skew using constant-time comparison."""
    cleaned = (candidate or "").strip().replace(" ", "")
    if not cleaned.isdigit() or len(cleaned) != 6 or not secret:
        return False
    now = int(time.time())
    for offset in range(-window, window + 1):
        expected = generate_totp_code(secret, for_time=now + offset * 30)
        if hmac.compare_digest(expected, cleaned):
            return True
    return False


def build_otpauth_uri(secret: str, account_email: str, issuer: str = "StudentForge Admin") -> str:
    label = quote(f"{issuer}:{account_email}")
    return f"otpauth://totp/{label}?secret={secret}&issuer={quote(issuer)}&algorithm=SHA1&digits=6&period=30"


def generate_email_otp() -> str:
    """Cryptographically random 6-digit numeric code for email MFA fallback."""
    return str(secrets.randbelow(900000) + 100000)
