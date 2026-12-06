import smtplib
import ssl
from email.message import EmailMessage
from typing import Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.logging import logger
from app.db.models import EmailLog

settings = get_settings()


def get_frontend_url() -> str:
    return settings.FRONTEND_URL.rstrip("/")


def dispatch_email(
    db: Session,
    *,
    to_email: str,
    to_name: str,
    subject: str,
    html_body: str,
    text_body: str,
    setup_link: Optional[str] = None,
    user_code: Optional[str] = None,
) -> EmailLog:
    status = "QUEUED_LOCAL"
    error_message: Optional[str] = None

    if (
        settings.SMTP_ENABLED
        and settings.SMTP_HOST
        and settings.SMTP_USER
        and settings.SMTP_PASS
    ):
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            sender_addr = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
            msg["From"] = f"{settings.SMTP_FROM_NAME} <{sender_addr}>"
            msg["To"] = f"{to_name} <{to_email}>"
            msg.set_content(text_body)
            msg.add_alternative(html_body, subtype="html")

            context = ssl.create_default_context()
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                server.ehlo()
                if settings.SMTP_USE_TLS:
                    server.starttls(context=context)
                    server.ehlo()
                server.login(settings.SMTP_USER, settings.SMTP_PASS)
                server.send_message(msg)

            status = "SENT_SMTP"
            logger.info("Sent SMTP email to %s (%s)", to_email, subject)
        except Exception as exc:
            status = "FAILED"
            error_message = str(exc)
            logger.warning("Gmail SMTP delivery failed for %s: %s", to_email, exc)
    else:
        logger.info("Email queued locally for %s (%s)", to_email, subject)

    log_entry = EmailLog(
        to_email=to_email,
        to_name=to_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        setup_link=setup_link,
        user_code=user_code,
        status=status,
        error_message=error_message,
    )
    db.add(log_entry)
    db.flush()
    return log_entry


def send_student_onboarding_email(
    db: Session,
    *,
    to_email: str,
    full_name: str,
    user_code: str,
    setup_token: str,
    project_title: str,
    package_name: str,
    order_code: str,
    invoice_number: str,
) -> EmailLog:
    setup_link = f"{get_frontend_url()}/setup-password?token={setup_token}"
    subject = f"Welcome to StudentForge Technology — Your Unique ID ({user_code}) & Password Setup"

    html_body = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f0a2b; color: #ffffff; border-radius: 14px; overflow: hidden;">
      <div style="padding: 32px; background: linear-gradient(135deg, #1d114d 0%, #4d26c4 100%);">
        <div style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #c4b5fd; font-weight: 700;">StudentForge Technology</div>
        <h1 style="margin: 10px 0 0; font-size: 24px; color: #ffffff;">Project Request &amp; Package Confirmed</h1>
        <p style="margin: 8px 0 0; color: #e2e8f0; font-size: 13px;">Order: {order_code} &bull; Invoice: {invoice_number} &bull; {package_name}</p>
      </div>
      <div style="padding: 32px; background: #ffffff; color: #0f172a;">
        <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{full_name}</strong>,</p>
        <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #334155;">
          Thank you for choosing <strong>StudentForge Technology</strong> for <strong>{project_title}</strong>. Your student workspace and billing invoice are ready.
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin-bottom: 22px;">
          <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Your Unique Student User ID</div>
          <div style="font-size: 22px; font-weight: 700; color: #4d26c4; font-family: monospace; margin-top: 4px;">{user_code}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 6px;">Registered Email: {to_email}</div>
        </div>
        <p style="margin: 0 0 18px; font-size: 14px; color: #475569; line-height: 1.6;">
          Click below to set your password and open your personalized project tracking dashboard (GitHub repo, live domain, developer details, invoice PDF &amp; team updates):
        </p>
        <a href="{setup_link}" style="display: inline-block; background: #5e24e4; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 13px 26px; border-radius: 8px;">Set Up Password &amp; Open Dashboard</a>
        <p style="margin: 20px 0 0; font-size: 12px; color: #64748b; word-break: break-all;">
          Direct link: <a href="{setup_link}" style="color: #5e24e4;">{setup_link}</a>
        </p>
      </div>
    </div>
    """

    text_body = (
        f"Hello {full_name},\n\n"
        f"Your project '{project_title}' ({package_name}, Order {order_code}, Invoice {invoice_number}) is confirmed.\n"
        f"Unique User ID: {user_code}\n"
        f"Registered Email: {to_email}\n"
        f"Set up your password here: {setup_link}\n\n"
        "— StudentForge Technology"
    )

    return dispatch_email(
        db,
        to_email=to_email,
        to_name=full_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        setup_link=setup_link,
        user_code=user_code,
    )


def send_team_member_invite_email(
    db: Session,
    *,
    to_email: str,
    full_name: str,
    user_code: str,
    setup_token: str,
    project_title: str,
    lead_name: str,
    role_in_team: str,
) -> EmailLog:
    setup_link = f"{get_frontend_url()}/setup-password?token={setup_token}"
    subject = f"Team Invitation: '{project_title}' on StudentForge Technology ({user_code})"

    html_body = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f0a2b; color: #ffffff; border-radius: 14px; overflow: hidden;">
      <div style="padding: 28px 32px; background: linear-gradient(135deg, #1d114d 0%, #4d26c4 100%);">
        <div style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #c4b5fd; font-weight: 700;">StudentForge Technology &bull; Team Access</div>
        <h1 style="margin: 8px 0 0; font-size: 22px; color: #ffffff;">You Were Added to a Project Team</h1>
      </div>
      <div style="padding: 30px 32px; background: #ffffff; color: #0f172a;">
        <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{full_name}</strong>,</p>
        <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #334155;">
          <strong>{lead_name}</strong> added you as <strong>{role_in_team}</strong> for <strong>{project_title}</strong>.
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 22px;">
          <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Your Unique Team User ID</div>
          <div style="font-size: 20px; font-weight: 700; color: #4d26c4; font-family: monospace; margin-top: 4px;">{user_code}</div>
        </div>
        <a href="{setup_link}" style="display: inline-block; background: #5e24e4; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 8px;">Set Password &amp; View Project Dashboard</a>
        <p style="margin: 20px 0 0; font-size: 12px; color: #64748b; word-break: break-all;">{setup_link}</p>
      </div>
    </div>
    """

    text_body = (
        f"Hello {full_name},\n\n"
        f"{lead_name} added you as {role_in_team} on '{project_title}'.\n"
        f"Unique User ID: {user_code}\n"
        f"Activate dashboard: {setup_link}\n"
    )

    return dispatch_email(
        db,
        to_email=to_email,
        to_name=full_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        setup_link=setup_link,
        user_code=user_code,
    )


def send_password_reset_email(
    db: Session,
    *,
    to_email: str,
    full_name: str,
    user_code: str,
    setup_token: str,
) -> EmailLog:
    setup_link = f"{get_frontend_url()}/setup-password?token={setup_token}"
    subject = f"StudentForge Technology — Password Setup / Reset Link ({user_code})"

    html_body = f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; color: #1d114d;">Password Setup / Reset</h2>
      <p style="font-size: 15px; color: #334155;">Hello <strong>{full_name}</strong> (User ID: <code>{user_code}</code>),</p>
      <p style="font-size: 14px; color: #475569; line-height: 1.6;">Use the link below to configure a new password for your StudentForge Technology dashboard.</p>
      <a href="{setup_link}" style="display: inline-block; margin: 16px 0; background: #5e24e4; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 22px; border-radius: 8px;">Set New Password</a>
      <p style="font-size: 12px; color: #64748b; word-break: break-all;">{setup_link}</p>
    </div>
    """

    text_body = f"Hello {full_name} ({user_code}), set your password here: {setup_link}"

    return dispatch_email(
        db,
        to_email=to_email,
        to_name=full_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        setup_link=setup_link,
        user_code=user_code,
    )
