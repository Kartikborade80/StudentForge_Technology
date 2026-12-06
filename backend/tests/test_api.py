import os
import shutil
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest
from fastapi.testclient import TestClient

# Isolated test environment: SQLite allowed ONLY when APP_ENV=test
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

os.environ["APP_ENV"] = "test"
os.environ["DATABASE_URL"] = f"sqlite:///{BACKEND_DIR / 'test_suite.db'}"
os.environ["SMTP_ENABLED"] = "false"
os.environ["UPLOAD_DIR"] = str(BACKEND_DIR / "test_uploads")
os.environ["SEED_ADMIN_EMAIL"] = "admin@studentforgetech.com"
os.environ["SEED_ADMIN_PASSWORD"] = "Admin@Forge2026"

from app.core.config import Settings, get_settings  # noqa: E402
from app.db.seed import ensure_tables_and_seed  # noqa: E402
from app.db.session import engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.mfa_service import generate_totp_code  # noqa: E402

get_settings.cache_clear()
_ADMIN_TOTP_CACHE: dict[str, str] = {}


def login_admin_with_mfa(client: TestClient, identifier: str = "ADM-2026-001", password: str = "Admin@Forge2026"):
    step1 = client.post(
        "/api/v1/auth/admin-login",
        json={"identifier": identifier, "password": password},
    )
    assert step1.status_code == 200, step1.text
    s1 = step1.json()
    assert s1["mfa_required"] is True

    # Challenge token must NOT grant direct admin overview access
    assert (
        client.get(
            "/api/v1/admin/overview",
            headers={"Authorization": f"Bearer {s1['challenge_token']}"},
        ).status_code
        == 401
    )

    if s1.get("manual_secret"):
        _ADMIN_TOTP_CACHE[identifier] = s1["manual_secret"]
    else:
        assert "manual_secret" not in s1
        assert "otpauth_uri" not in s1

    secret = _ADMIN_TOTP_CACHE[identifier]
    totp = generate_totp_code(secret)
    step2 = client.post(
        "/api/v1/auth/admin-mfa/verify",
        json={"challenge_token": s1["challenge_token"], "code": totp},
    )
    assert step2.status_code == 200, step2.text
    client.cookies.clear()
    return step2.json(), s1


@pytest.fixture(scope="module")
def client():
    test_db = BACKEND_DIR / "test_suite.db"
    test_uploads = BACKEND_DIR / "test_uploads"
    if test_db.exists():
        test_db.unlink()
    ensure_tables_and_seed()
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if test_db.exists():
        test_db.unlink(missing_ok=True)
    if test_uploads.exists():
        shutil.rmtree(test_uploads, ignore_errors=True)


def test_production_database_policy_rejects_sqlite():
    prod_settings = Settings(
        APP_ENV="production",
        DATABASE_URL="sqlite:///./should_fail.db",
    )
    with pytest.raises(RuntimeError, match="SQLite is strictly restricted"):
        prod_settings.validate_database_policy()

    pg_settings = Settings(
        APP_ENV="production",
        DATABASE_URL="postgresql://postgres:secret@db.newref.supabase.co:5432/postgres",
    )
    normalized = pg_settings.validate_database_policy()
    assert normalized.startswith("postgresql+psycopg://")
    assert "sslmode=require" in normalized


def test_supabase_publishable_and_secret_api_keys_headers():
    from app.services.storage_service import build_supabase_headers

    new_key_settings = Settings(
        APP_ENV="test",
        DATABASE_URL="sqlite:///:memory:",
        SUPABASE_URL="https://itlaylotsdwiqtooorhv.supabase.co",
        SUPABASE_ANON_KEY="sb_publishable_test_key",
        SUPABASE_SERVICE_ROLE_KEY="sb_secret_test_key",
    )
    assert new_key_settings.supabase_key_mode == "publishable_secret"
    headers = build_supabase_headers("application/pdf", cfg=new_key_settings)
    assert headers == {"apikey": "sb_secret_test_key", "Content-Type": "application/pdf"}
    assert "Authorization" not in headers

    alias_settings = Settings(
        APP_ENV="test",
        DATABASE_URL="sqlite:///:memory:",
        SUPABASE_PUBLISHABLE_KEY="sb_publishable_alias",
        SUPABASE_SECRET_KEY="sb_secret_alias",
    )
    assert alias_settings.supabase_public_key == "sb_publishable_alias"
    assert alias_settings.supabase_secret_key == "sb_secret_alias"

    legacy_settings = Settings(
        APP_ENV="test",
        DATABASE_URL="sqlite:///:memory:",
        SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.legacy",
    )
    assert legacy_settings.supabase_key_mode == "legacy_jwt"
    legacy_headers = build_supabase_headers(cfg=legacy_settings)
    assert legacy_headers["apikey"].startswith("eyJ")
    assert legacy_headers["Authorization"] == f"Bearer {legacy_settings.supabase_secret_key}"


def test_health_and_public_endpoints(client: TestClient):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"
    assert client.get("/docs").status_code == 200

    site = client.get("/api/v1/public/site")
    assert site.status_code == 200
    data = site.json()
    assert len(data["packages"]) >= 4
    assert data["showcase_projects"] == []
    assert data["developers"] == []
    assert len(data["faqs"]) >= 3
    assert data["settings"]["founder_email"] == "kartikborade2006@gmail.com"
    assert data["settings"]["company_phone"] == "+91 8010374800"
    assert data["settings"]["founder_title"] == "Founder, StudentForge Technology"
    assert data["settings"]["founder_linkedin"] == "https://www.linkedin.com/in/kartikborade/"
    assert data["settings"]["founder_github"] == "https://github.com/Kartikborade80"
    assert data["settings"]["founder_portfolio"] == "https://kartik-borade-portfolio.vercel.app/"

    # Security headers present
    assert site.headers.get("x-content-type-options") == "nosniff"
    assert site.headers.get("x-frame-options") == "DENY"

    # Showcase empty state & 404 check
    filtered = client.get("/api/v1/public/showcase")
    assert filtered.status_code == 200
    assert filtered.json()["projects"] == []
    assert client.get("/api/v1/public/showcase/nonexistent-slug").status_code == 404

    # Public contact form
    contact_res = client.post(
        "/api/v1/public/contact",
        json={
            "name": "Test Caller",
            "email": "caller@college.edu",
            "phone": "+91 90000 11111",
            "academic_level": "Diploma",
            "subject": "Custom IoT Query",
            "message": "Need assistance with an ESP32 telemetry capstone.",
        },
    )
    assert contact_res.status_code == 200
    assert contact_res.json()["success"] is True


def test_auth_boundaries_and_cross_tenant_isolation(client: TestClient):
    # Unauthenticated access rejected
    assert client.get("/api/v1/student/dashboard").status_code == 401
    assert client.get("/api/v1/admin/overview").status_code == 401

    # Admin cannot log in via student login endpoint; Student cannot log in via admin login endpoint
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"identifier": "admin@studentforgetech.com", "password": "Admin@Forge2026"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/auth/admin-login",
            json={"identifier": "SFT-2026-1001", "password": "Student@2026"},
        ).status_code
        == 401
    )

    # Seeded administrator login requires 2-step MFA; challenge cannot bypass MFA
    admin_data, s1 = login_admin_with_mfa(client)
    assert s1["mfa_setup_required"] is True
    assert admin_data["user"]["role"] == "ADMIN"

    # Second admin login never re-exposes manual_secret or otpauth_uri
    admin_data_2, s2 = login_admin_with_mfa(client)
    assert s2["mfa_setup_required"] is False
    assert admin_data_2["user"]["role"] == "ADMIN"

    # Verify logout revokes JWT immediately
    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {admin_data_2['access_token']}"},
    )
    assert logout_res.status_code == 200
    assert (
        client.get(
            "/api/v1/admin/overview",
            headers={"Authorization": f"Bearer {admin_data_2['access_token']}"},
        ).status_code
        == 401
    )

    # Admin password reset cannot be abused via public request-reset endpoint
    reset_block = client.post(
        "/api/v1/auth/request-reset",
        json={"identifier": "ADM-2026-001"},
    )
    assert reset_block.status_code == 200
    assert "email_preview" not in reset_block.json() or reset_block.json()["email_preview"] is None


def test_full_e2e_purchase_team_documents_invoices_and_admin_cms(client: TestClient):
    pkgs = client.get("/api/v1/public/packages").json()["packages"]
    starter_pkg = next(p for p in pkgs if p["slug"] == "starter-mini-project")  # max_team_size = 2
    degree_pkg = next(p for p in pkgs if p["slug"] == "degree-capstone-fullstack")

    # Enforce package max_team_size on submission
    too_many_res = client.post(
        "/api/v1/projects/submit",
        json={
            "package_id": starter_pkg["id"],
            "payment_plan": "FULL",
            "full_name": "Team Overflow",
            "email": "overflow@college.edu",
            "phone": "+91 90000 11112",
            "college": "Test Poly",
            "degree_program": "Diploma IT",
            "title": "Overflow Project",
            "category": "Web Application",
            "academic_level": "Diploma",
            "tech_stack": "Next.js",
            "description": "Testing max team validation.",
            "team_members": [
                {"full_name": "M1", "email": "m1@college.edu"},
                {"full_name": "M2", "email": "m2@college.edu"},
            ],
        },
    )
    assert too_many_res.status_code == 400

    # Valid 50% booking deposit submission with 1 team member
    submit_res = client.post(
        "/api/v1/projects/submit",
        json={
            "package_id": degree_pkg["id"],
            "payment_plan": "DEPOSIT_50",
            "payment_method": "UPI",
            "full_name": "Pytest Lead Student",
            "email": "lead.pytest@college.edu",
            "phone": "+91 98111 22334",
            "college": "Test Institute of Technology",
            "degree_program": "B.Tech CSE",
            "semester": "Sem 8",
            "title": "Pytest Verified FastAPI Portal",
            "category": "Web Application",
            "academic_level": "B.E. / B.Tech",
            "tech_stack": "Next.js, Python FastAPI, PostgreSQL",
            "description": "End-to-end automated integration test project.",
            "features_requested": "Auth, Invoices, Documents, Notifications",
            "team_members": [
                {
                    "full_name": "Pytest Teammate",
                    "email": "mate.pytest@college.edu",
                    "phone": "+91 98111 55667",
                    "role_in_team": "QA & Docs",
                }
            ],
        },
    )
    assert submit_res.status_code == 200
    sub = submit_res.json()
    assert sub["user_code"].startswith("SFT-")
    assert sub["invoice_number"].startswith("INV-SFT-")
    assert sub["amount_paid"] == pytest.approx(degree_pkg["price_inr"] * 0.5)

    # Setup password + reject token reuse
    lead_token = parse_qs(urlparse(sub["email_delivery"]["setup_link"]).query)["token"][0]
    assert client.get(f"/api/v1/auth/setup-password?token={lead_token}").status_code == 200
    setup_res = client.post(
        "/api/v1/auth/setup-password",
        json={"token": lead_token, "password": "SecurePassword@123"},
    )
    assert setup_res.status_code == 200
    assert (
        client.post(
            "/api/v1/auth/setup-password",
            json={"token": lead_token, "password": "ReuseAttempt@123"},
        ).status_code
        == 400
    )

    lead_headers = {"Authorization": f"Bearer {setup_res.json()['access_token']}"}
    assert client.get("/api/v1/admin/overview", headers=lead_headers).status_code == 403

    # Lead dashboard, partial invoice balance check, PDF download
    dash = client.get("/api/v1/student/dashboard", headers=lead_headers).json()
    proj_id = dash["projects"][0]["id"]
    inv = dash["projects"][0]["invoices"][0]
    assert inv["status"] == "PARTIAL"
    assert inv["balance_due_inr"] == pytest.approx(degree_pkg["price_inr"] * 0.5)

    pdf_res = client.get(f"/api/v1/projects/invoices/{inv['id']}/pdf", headers=lead_headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content[:4] == b"%PDF"

    # Reject disallowed executable upload; accept valid PDF/txt upload & download
    bad_upload = client.post(
        f"/api/v1/projects/{proj_id}/documents",
        headers=lead_headers,
        data={"title": "Malware", "doc_type": "OTHER"},
        files={"file": ("bad.exe", b"MZ", "application/octet-stream")},
    )
    assert bad_upload.status_code == 400

    upload_res = client.post(
        f"/api/v1/projects/{proj_id}/documents",
        headers=lead_headers,
        data={"title": "Project Synopsis", "doc_type": "SYNOPSIS"},
        files={"file": ("synopsis.txt", b"StudentForge Synopsis Content", "text/plain")},
    )
    assert upload_res.status_code == 200
    doc_id = upload_res.json()["document"]["id"]
    assert b"StudentForge Synopsis Content" in client.get(
        f"/api/v1/projects/documents/{doc_id}/download", headers=lead_headers
    ).content

    # Another independent student cannot access lead's invoice/doc/team or log into admin portal
    other_sub_res = client.post(
        "/api/v1/projects/submit",
        json={
            "package_id": starter_pkg["id"],
            "payment_plan": "FULL",
            "payment_method": "UPI",
            "full_name": "Other Pytest Student",
            "email": "other.pytest@college.edu",
            "phone": "+91 98111 99887",
            "college": "Other Test College",
            "degree_program": "Diploma Computer",
            "title": "Other Student Isolation App",
            "category": "Web Application",
            "academic_level": "Diploma",
            "tech_stack": "Next.js, FastAPI",
            "description": "Cross-tenant isolation check project.",
            "team_members": [],
        },
    )
    assert other_sub_res.status_code == 200
    other_sub = other_sub_res.json()
    other_token = parse_qs(urlparse(other_sub["email_delivery"]["setup_link"]).query)["token"][0]
    other_setup = client.post(
        "/api/v1/auth/setup-password",
        json={"token": other_token, "password": "OtherPassword@123"},
    )
    assert other_setup.status_code == 200
    other_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": other_sub["user_code"], "password": "OtherPassword@123"},
    )
    assert other_login.status_code == 200
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}
    assert (
        client.post(
            "/api/v1/auth/admin-login",
            json={"identifier": other_sub["user_code"], "password": "OtherPassword@123"},
        ).status_code
        == 401
    )
    assert client.get(f"/api/v1/projects/invoices/{inv['id']}/pdf", headers=other_headers).status_code == 403
    assert client.get(f"/api/v1/projects/documents/{doc_id}/download", headers=other_headers).status_code == 403
    other_dash = client.get("/api/v1/student/dashboard", headers=other_headers).json()
    other_proj_id = other_dash["projects"][0]["id"]

    # Team member setup & email login + shared visibility + restrictions
    mate_token = parse_qs(urlparse(sub["team_emails"][0]["setup_link"]).query)["token"][0]
    mate_setup = client.post(
        "/api/v1/auth/setup-password",
        json={"token": mate_token, "password": "MatePassword@123"},
    )
    assert mate_setup.status_code == 200
    mate_login = client.post(
        "/api/v1/auth/login",
        json={"identifier": "mate.pytest@college.edu", "password": "MatePassword@123"},
    )
    assert mate_login.status_code == 200
    assert mate_login.json()["user"]["role"] == "TEAM_MEMBER"
    mate_headers = {"Authorization": f"Bearer {mate_login.json()['access_token']}"}

    # Teammate cannot add new members (lead/admin only)
    assert (
        client.post(
            "/api/v1/student/team",
            headers=mate_headers,
            json={"project_id": proj_id, "full_name": "Unauthorized", "email": "u@college.edu"},
        ).status_code
        == 403
    )

    # Admin full management & CMS mutations reflected publicly (via MFA)
    admin_login, _ = login_admin_with_mfa(client)
    admin_headers = {"Authorization": f"Bearer {admin_login['access_token']}"}

    # Test approve/reject decision workflow
    dec_res = client.post(
        f"/api/v1/admin/projects/{proj_id}/decision",
        headers=admin_headers,
        json={"decision": "APPROVED", "reason": "Approved for architecture sprint."},
    )
    assert dec_res.status_code == 200
    assert dec_res.json()["status"] == "APPROVED"

    # Student profile update + password rotation
    prof_res = client.patch(
        "/api/v1/student/profile",
        headers=lead_headers,
        json={"phone": "+91 8010374800", "semester": "Sem 8 Honors"},
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["user"]["phone"] == "+91 8010374800"

    pw_res = client.post(
        "/api/v1/student/change-password",
        headers=lead_headers,
        json={"current_password": "SecurePassword@123", "new_password": "NewSecurePassword@456"},
    )
    assert pw_res.status_code == 200
    assert client.get("/api/v1/student/dashboard", headers=lead_headers).status_code == 401
    lead_headers = {"Authorization": f"Bearer {pw_res.json()['access_token']}"}

    dev_res = client.post(
        "/api/v1/admin/developers",
        headers=admin_headers,
        json={
            "name": "Pytest Assigned Engineer",
            "role": "Senior Systems Architect",
            "specialization": "Python FastAPI, PostgreSQL, Next.js",
            "email": "engineer.pytest@studentforgetech.com",
            "phone": "+91 98230 99999",
            "experience_years": 5,
            "bio": "Automated pytest verification mentor.",
        },
    )
    assert dev_res.status_code == 200
    dev_id = dev_res.json()["developer_id"]

    overview = client.get("/api/v1/admin/overview", headers=admin_headers).json()
    assert len(overview["developers"]) >= 1
    assert len(overview["inquiries"]) >= 1

    # Update project + milestones + notify team
    assert (
        client.patch(
            f"/api/v1/admin/projects/{proj_id}",
            headers=admin_headers,
            json={
                "status": "TESTING",
                "progress_percent": 85,
                "developer_id": dev_id,
                "github_repo_url": "https://github.com/studentforge/pytest-repo",
                "live_domain_url": "https://pytest.studentforgetech.com",
                "notify_team": True,
            },
        ).status_code
        == 200
    )

    ms_res = client.post(
        f"/api/v1/admin/projects/{proj_id}/milestones",
        headers=admin_headers,
        json={"title": "Final Viva Review", "status": "IN_PROGRESS"},
    )
    assert ms_res.status_code == 200
    ms_id = ms_res.json()["milestone_id"]
    assert client.patch(
        f"/api/v1/admin/milestones/{ms_id}",
        headers=admin_headers,
        json={"status": "COMPLETED"},
    ).status_code == 200

    # Teammate sees updates + notification + marks read
    mate_dash = client.get("/api/v1/student/dashboard", headers=mate_headers).json()
    assert mate_dash["projects"][0]["progress_percent"] == 85
    unread_ids = [n["id"] for n in mate_dash["notifications"] if not n["is_read"]]
    assert len(unread_ids) >= 1
    assert (
        client.post(
            "/api/v1/student/notifications/read",
            headers=mate_headers,
            json={"notification_ids": unread_ids},
        ).status_code
        == 200
    )

    # Admin Showcase CMS + Site Settings CMS -> live on public API
    sc_res = client.post(
        "/api/v1/admin/showcase",
        headers=admin_headers,
        json={
            "title": "Pytest Showcase Project",
            "short_summary": "Verified automated showcase build",
            "client_college": "Pytest University",
            "tech_stack": ["FastAPI", "Next.js"],
            "features": ["JWT Auth"],
            "deliverables": ["GitHub Repo"],
            "is_featured": True,
            "is_published": True,
        },
    )
    assert sc_res.status_code == 200
    sc_id = sc_res.json()["showcase_id"]
    public_showcase = client.get("/api/v1/public/showcase?q=Pytest").json()["projects"]
    assert len(public_showcase) == 1
    assert client.get(f"/api/v1/public/showcase/{public_showcase[0]['slug']}").status_code == 200
    assert client.delete(f"/api/v1/admin/showcase/{sc_id}", headers=admin_headers).status_code == 200

    assert (
        client.patch(
            "/api/v1/admin/site-settings",
            headers=admin_headers,
            json={"stats_projects_delivered": "500+"},
        ).status_code
        == 200
    )
    assert client.get("/api/v1/public/site").json()["settings"]["stats_projects_delivered"] == "500+"

    # CSV Report Export
    csv_res = client.get("/api/v1/admin/reports/projects.csv", headers=admin_headers)
    assert csv_res.status_code == 200
    assert "Pytest Verified FastAPI Portal" in csv_res.text

    # Delete projects & temporary developer cleanly
    assert client.delete(f"/api/v1/admin/projects/{proj_id}", headers=admin_headers).status_code == 200
    assert client.delete(f"/api/v1/admin/projects/{other_proj_id}", headers=admin_headers).status_code == 200
    assert client.delete(f"/api/v1/admin/developers/{dev_id}", headers=admin_headers).status_code == 200


def test_coupon_bypass_free100_skips_package_and_payment(client: TestClient):
    # Invalid coupon rejected
    bad = client.post(
        "/api/v1/projects/submit",
        json={
            "coupon_code": "INVALID99",
            "full_name": "Bad Coupon User",
            "email": "badcoupon@college.edu",
            "phone": "+91 98111 00001",
            "college": "Test Poly",
            "degree_program": "Diploma IT",
            "title": "Invalid Coupon App",
            "category": "Web Application",
            "academic_level": "Diploma",
            "tech_stack": "Next.js, FastAPI",
            "description": "Should fail with invalid coupon.",
        },
    )
    assert bad.status_code == 400

    # Valid FREE100% coupon skips package_id & bypasses payment (₹0)
    ok = client.post(
        "/api/v1/projects/submit",
        json={
            "package_id": None,
            "coupon_code": "free100%",
            "payment_plan": "COUPON_FREE",
            "payment_method": "COUPON_BYPASS (FREE100%)",
            "full_name": "Coupon Bypass Student",
            "email": "coupon.bypass@college.edu",
            "phone": "+91 98111 00002",
            "college": "Test Engineering College",
            "degree_program": "B.Tech CSE",
            "title": "Zero Payment Bypass Project",
            "category": "Web Application",
            "academic_level": "B.E. / B.Tech",
            "tech_stack": "Next.js, Python FastAPI",
            "description": "Submitted directly with FREE100% coupon bypass.",
        },
    )
    assert ok.status_code == 200
    data = ok.json()
    assert data["amount_paid"] == 0.0
    assert data["payment_ref"].startswith("CPN-FREE100-")

    # Cleanup via MFA Admin
    admin_login, _ = login_admin_with_mfa(client)
    admin_headers = {"Authorization": f"Bearer {admin_login['access_token']}"}
    ov = client.get("/api/v1/admin/overview", headers=admin_headers).json()
    assert len(ov["audit_logs"]) >= 1
    proj = next(p for p in ov["projects"] if p["order_code"] == data["order_code"])
    assert proj["payment_status"] == "PAID"
    assert proj["invoices"][0]["total_inr"] == 0.0
    assert proj["invoices"][0]["balance_due_inr"] == 0.0
    assert client.delete(f"/api/v1/admin/projects/{proj['id']}", headers=admin_headers).status_code == 200


def test_login_rate_limiting_and_csrf_cookie_protection(client: TestClient):
    # Test brute-force lockout after MAX_FAILED_LOGIN_ATTEMPTS (5)
    for _ in range(5):
        r = client.post(
            "/api/v1/auth/login",
            json={"identifier": "bruteforce@college.edu", "password": "WrongPassword!"},
        )
        assert r.status_code == 401

    locked = client.post(
        "/api/v1/auth/login",
        json={"identifier": "bruteforce@college.edu", "password": "WrongPassword!"},
    )
    assert locked.status_code == 429

    # Test cookie-authenticated POST without matching X-CSRF-Token is blocked (403)
    admin_login, _ = login_admin_with_mfa(client)
    client.cookies.set("sf_access_token", admin_login["access_token"])
    client.cookies.set("sf_csrf_token", "valid-csrf-cookie")
    csrf_fail = client.post(
        "/api/v1/admin/faqs",
        json={"question": "Should Fail CSRF", "answer": "Blocked without header", "sort_order": 99},
    )
    assert csrf_fail.status_code == 403
    csrf_ok = client.post(
        "/api/v1/admin/faqs",
        headers={"X-CSRF-Token": "valid-csrf-cookie"},
        json={"question": "CSRF Header Verified FAQ", "answer": "Allowed cleanly", "sort_order": 99},
    )
    assert csrf_ok.status_code == 200
    faq_id = csrf_ok.json()["faq_id"]
    assert (
        client.delete(
            f"/api/v1/admin/faqs/{faq_id}",
            headers={"Authorization": f"Bearer {admin_login['access_token']}"},
        ).status_code
        == 200
    )
    client.cookies.clear()
