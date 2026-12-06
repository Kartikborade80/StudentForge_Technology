import smtplib
import socket
import ssl
import time
from email.message import EmailMessage
from html import escape
from typing import Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.logging import logger
from app.db.models import EmailLog

SUPPORT_PHONE_DISPLAY = "+91 8010374800"
SUPPORT_WHATSAPP_URL = "https://wa.me/918010374800"
SUPPORT_EMAIL = "kartikborade2006@gmail.com"


def get_frontend_url() -> str:
    return get_settings().FRONTEND_URL.rstrip("/")


def get_admin_portal_url() -> str:
    return get_settings().ADMIN_PORTAL_URL.rstrip("/")


def _render_branded_email(
    *,
    badge: str,
    title: str,
    subtitle: str,
    body_html: str,
    cta_url: Optional[str] = None,
    cta_label: Optional[str] = None,
) -> str:
    cta_block = ""
    if cta_url and cta_label:
        safe_url = escape(cta_url, quote=True)
        cta_block = f"""
        <div style="margin: 22px 0 8px;">
          <a href="{safe_url}" style="display: inline-block; background: #5e24e4; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 13px 24px; border-radius: 8px;">
            {escape(cta_label)}
          </a>
        </div>
        <p style="margin: 12px 0 0; font-size: 12px; color: #64748b; word-break: break-all;">
          Direct link: <a href="{safe_url}" style="color: #5e24e4;">{safe_url}</a>
        </p>
        """

    return f"""
    <div style="font-family: Inter, Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #0f0a2b; color: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0;">
      <div style="padding: 28px 32px; background: linear-gradient(135deg, #1d114d 0%, #4d26c4 100%);">
        <div style="font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #c4b5fd; font-weight: 700;">
          {escape(badge)}
        </div>
        <h1 style="margin: 8px 0 0; font-size: 22px; color: #ffffff; line-height: 1.3;">
          {escape(title)}
        </h1>
        <p style="margin: 8px 0 0; color: #e2e8f0; font-size: 13px;">
          {escape(subtitle)}
        </p>
      </div>
      <div style="padding: 28px 32px; background: #ffffff; color: #0f172a;">
        {body_html}
        {cta_block}
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 26px 0 18px;" />
        <div style="font-size: 12px; color: #64748b; line-height: 1.6;">
          <strong style="color: #1e293b;">StudentForge Technology</strong> &bull; Pune, Maharashtra<br />
          Call / WhatsApp: <a href="tel:+918010374800" style="color: #5e24e4; text-decoration: none;">{SUPPORT_PHONE_DISPLAY}</a>
          &bull; <a href="{SUPPORT_WHATSAPP_URL}" style="color: #5e24e4; text-decoration: none;">Chat on WhatsApp</a>
          &bull; Email: <a href="mailto:{SUPPORT_EMAIL}" style="color: #5e24e4; text-decoration: none;">{SUPPORT_EMAIL}</a>
        </div>
      </div>
    </div>
    """


def _resolve_ipv4_host(hostname: str) -> str:
    """Resolve IPv4 first to avoid container IPv6-only ENETUNREACH errors."""
    try:
        infos = socket.getaddrinfo(hostname, None, socket.AF_INET, socket.SOCK_STREAM)
        if infos:
            return infos[0][4][0]
    except OSError:
        pass
    return hostname


def attempt_smtp_send(msg: EmailMessage) -> None:
    """
    Deliver an EmailMessage via Gmail SMTP with retry and port 587 STARTTLS -> port 465 SSL fallback.
    """
    settings = get_settings()
    context = ssl.create_default_context()
    last_exc: Optional[Exception] = None
    connect_host = _resolve_ipv4_host(settings.SMTP_HOST)

    attempts = [
        ("starttls", settings.SMTP_HOST, settings.SMTP_PORT),
        ("starttls_ipv4", connect_host, settings.SMTP_PORT),
        ("ssl_465", settings.SMTP_HOST, 465),
    ]

    for mode, host, port in attempts:
        try:
            if mode == "ssl_465":
                with smtplib.SMTP_SSL(host, port, timeout=12, context=context) as server:
                    server.ehlo()
                    server.login(settings.SMTP_USER, settings.SMTP_PASS)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(host, port, timeout=12) as server:
                    server.ehlo()
                    if settings.SMTP_USE_TLS:
                        server.starttls(context=context)
                        server.ehlo()
                    server.login(settings.SMTP_USER, settings.SMTP_PASS)
                    server.send_message(msg)
            return
        except Exception as exc:
            last_exc = exc
            logger.debug("SMTP attempt (%s %s:%s) failed: %s", mode, host, port, exc)
            time.sleep(0.25)

    if last_exc:
        raise last_exc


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
    settings = get_settings()
    status = "QUEUED_LOCAL"
    error_message: Optional[str] = None

    if settings.SMTP_ENABLED and settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASS:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            sender_addr = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
            msg["From"] = f"{settings.SMTP_FROM_NAME} <{sender_addr}>"
            msg["To"] = f"{to_name} <{to_email}>"
            msg.set_content(text_body)
            msg.add_alternative(html_body, subtype="html")
            attempt_smtp_send(msg)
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


def retry_email_log(db: Session, entry: EmailLog) -> EmailLog:
    settings = get_settings()
    if not (settings.SMTP_ENABLED and settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASS):
        entry.error_message = "SMTP is disabled or unconfigured."
        db.commit()
        return entry

    try:
        msg = EmailMessage()
        msg["Subject"] = entry.subject
        sender_addr = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
        msg["From"] = f"{settings.SMTP_FROM_NAME} <{sender_addr}>"
        msg["To"] = f"{entry.to_name} <{entry.to_email}>"
        msg.set_content(entry.text_body)
        msg.add_alternative(entry.html_body, subtype="html")
        attempt_smtp_send(msg)
        entry.status = "SENT_SMTP"
        entry.error_message = None
    except Exception as exc:
        entry.status = "FAILED"
        entry.error_message = str(exc)
    db.commit()
    return entry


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
    amount_paid: float = 0.0,
) -> EmailLog:
    setup_link = f"{get_frontend_url()}/setup-password?token={setup_token}"
    subject = f"Welcome to StudentForge Technology — User ID ({user_code}) & Password Setup"

    body_html = f"""
    <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{escape(full_name)}</strong>,</p>
    <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #334155;">
      Welcome to <strong>StudentForge Technology</strong>! Your project request for <strong>{escape(project_title)}</strong>
      and invoice <strong>{escape(invoice_number)}</strong> (Paid: <strong>&#8377;{amount_paid:,.0f}</strong>) are confirmed.
    </p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; margin-bottom: 18px;">
      <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Your Unique Student User ID</div>
      <div style="font-size: 22px; font-weight: 700; color: #4d26c4; font-family: monospace; margin-top: 4px;">{escape(user_code)}</div>
      <div style="font-size: 12px; color: #64748b; margin-top: 6px;">Registered Email: {escape(to_email)}</div>
    </div>
    <p style="margin: 0; font-size: 14px; color: #475569; line-height: 1.6;">
      Use the secure single-use link below to set your password and open your personalized dashboard:
    </p>
    """
    html_body = _render_branded_email(
        badge="StudentForge Technology • Welcome",
        title="Project Request & Workspace Ready",
        subtitle=f"Order {order_code} • Invoice {invoice_number} • {package_name}",
        body_html=body_html,
        cta_url=setup_link,
        cta_label="Set Up Password & Open Dashboard",
    )
    text_body = (
        f"Hello {full_name},\n\n"
        f"Welcome to StudentForge Technology! Project '{project_title}' ({package_name}, Order {order_code}, Invoice {invoice_number}, Paid INR {amount_paid:,.0f}) is confirmed.\n"
        f"Unique User ID: {user_code}\n"
        f"Set up password: {setup_link}\n"
        f"Support: {SUPPORT_PHONE_DISPLAY} ({SUPPORT_WHATSAPP_URL})\n"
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


def send_admin_new_project_email(
    db: Session,
    *,
    student_name: str,
    student_email: str,
    user_code: str,
    order_code: str,
    project_title: str,
    package_name: str,
    amount_paid: float,
    payment_method: str,
) -> EmailLog:
    settings = get_settings()
    admin_to = settings.SMTP_FROM_EMAIL or SUPPORT_EMAIL
    subject = f"[Admin Alert] New Project Request: {order_code} — {project_title}"
    body_html = f"""
    <p style="margin: 0 0 14px; font-size: 15px;">New student project submission received:</p>
    <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
      <tr><td style="padding: 6px 0; font-weight: 600;">Order Code:</td><td>{escape(order_code)}</td></tr>
      <tr><td style="padding: 6px 0; font-weight: 600;">Project:</td><td>{escape(project_title)}</td></tr>
      <tr><td style="padding: 6px 0; font-weight: 600;">Student:</td><td>{escape(student_name)} ({escape(user_code)} / {escape(student_email)})</td></tr>
      <tr><td style="padding: 6px 0; font-weight: 600;">Package:</td><td>{escape(package_name)}</td></tr>
      <tr><td style="padding: 6px 0; font-weight: 600;">Payment:</td><td>&#8377;{amount_paid:,.0f} via {escape(payment_method)}</td></tr>
    </table>
    """
    html_body = _render_branded_email(
        badge="Admin Notification",
        title=f"New Project Submission ({order_code})",
        subtitle=f"{student_name} • {package_name}",
        body_html=body_html,
        cta_url=f"{get_admin_portal_url()}/admin",
        cta_label="Open Administration Portal",
    )
    text_body = (
        f"New submission {order_code}: {project_title} by {student_name} ({user_code}, {student_email}). "
        f"Package: {package_name}. Paid INR {amount_paid:,.0f} via {payment_method}. Manage at {get_admin_portal_url()}/admin"
    )
    return dispatch_email(
        db,
        to_email=admin_to,
        to_name="StudentForge Administrator",
        subject=subject,
        html_body=html_body,
        text_body=text_body,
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
    body_html = f"""
    <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{escape(full_name)}</strong>,</p>
    <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #334155;">
      <strong>{escape(lead_name)}</strong> added you as <strong>{escape(role_in_team)}</strong> on <strong>{escape(project_title)}</strong>.
    </p>
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px;">
      <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Your Unique Team User ID</div>
      <div style="font-size: 20px; font-weight: 700; color: #4d26c4; font-family: monospace; margin-top: 4px;">{escape(user_code)}</div>
    </div>
    """
    html_body = _render_branded_email(
        badge="Team Member Access",
        title="You Were Added to a Project Team",
        subtitle=f"{project_title} • Role: {role_in_team}",
        body_html=body_html,
        cta_url=setup_link,
        cta_label="Set Password & Open Dashboard",
    )
    text_body = f"Hello {full_name}, {lead_name} added you to '{project_title}'. User ID: {user_code}. Activate: {setup_link}"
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
    body_html = f"""
    <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{escape(full_name)}</strong> (User ID: <code>{escape(user_code)}</code>),</p>
    <p style="font-size: 14px; color: #475569; line-height: 1.6;">
      Use the secure single-use button below to configure or reset the password for your StudentForge Technology account. This link expires in 48 hours.
    </p>
    """
    html_body = _render_branded_email(
        badge="Account Security",
        title="Password Setup & Reset",
        subtitle=f"Account {user_code}",
        body_html=body_html,
        cta_url=setup_link,
        cta_label="Configure Password",
    )
    text_body = f"Hello {full_name} ({user_code}), set or reset your password here: {setup_link}"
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


def send_contact_inquiry_emails(
    db: Session,
    *,
    name: str,
    email: str,
    phone: Optional[str],
    academic_level: Optional[str],
    subject_line: str,
    message: str,
) -> tuple[EmailLog, EmailLog]:
    settings = get_settings()
    admin_to = settings.SMTP_FROM_EMAIL or SUPPORT_EMAIL

    visitor_html = _render_branded_email(
        badge="Enquiry Confirmation",
        title="We Received Your Consultation Request",
        subtitle=f"Topic: {subject_line}",
        body_html=f"""
        <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{escape(name)}</strong>,</p>
        <p style="font-size: 14px; color: #334155; line-height: 1.6;">
          Thank you for contacting <strong>StudentForge Technology</strong>. Our engineering desk has received your enquiry regarding
          <strong>{escape(subject_line)}</strong> and will reach out shortly.
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; font-size: 13px; color: #475569;">
          Need immediate assistance? Call or WhatsApp <strong>{SUPPORT_PHONE_DISPLAY}</strong>.
        </div>
        """,
        cta_url=f"{get_frontend_url()}/packages",
        cta_label="Explore Project Packages",
    )
    visitor_log = dispatch_email(
        db,
        to_email=email,
        to_name=name,
        subject=f"StudentForge Technology — Enquiry Received: {subject_line}",
        html_body=visitor_html,
        text_body=f"Hello {name}, we received your enquiry '{subject_line}'. Call/WhatsApp {SUPPORT_PHONE_DISPLAY}.",
    )

    admin_html = _render_branded_email(
        badge="New Website Enquiry",
        title=f"Contact Form: {subject_line}",
        subtitle=f"From {name} ({email})",
        body_html=f"""
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
          <tr><td style="padding: 5px 0; font-weight: 600;">Name:</td><td>{escape(name)}</td></tr>
          <tr><td style="padding: 5px 0; font-weight: 600;">Email:</td><td>{escape(email)}</td></tr>
          <tr><td style="padding: 5px 0; font-weight: 600;">Phone:</td><td>{escape(phone or 'Not provided')}</td></tr>
          <tr><td style="padding: 5px 0; font-weight: 600;">Academic Track:</td><td>{escape(academic_level or 'Unspecified')}</td></tr>
          <tr><td style="padding: 5px 0; font-weight: 600; vertical-align: top;">Message:</td><td style="white-space: pre-line;">{escape(message)}</td></tr>
        </table>
        """,
        cta_url=f"{get_admin_portal_url()}/admin",
        cta_label="Review Inquiry in Admin Portal",
    )
    admin_log = dispatch_email(
        db,
        to_email=admin_to,
        to_name="StudentForge Administrator",
        subject=f"[Enquiry] {subject_line} — {name}",
        html_body=admin_html,
        text_body=f"Enquiry from {name} ({email}, {phone}): {subject_line}\n\n{message}",
    )
    return visitor_log, admin_log


def send_project_status_email(
    db: Session,
    *,
    to_email: str,
    full_name: str,
    user_code: str,
    order_code: str,
    project_title: str,
    status: str,
    progress_percent: int,
    reason_or_note: Optional[str] = None,
    github_repo_url: Optional[str] = None,
    live_domain_url: Optional[str] = None,
) -> EmailLog:
    status_label = status.replace("_", " ").title()
    if status == "APPROVED":
        subject = f"Project Approved ({order_code}) — '{project_title}' Moving to Architecture"
        headline = "Your Project Request Has Been Approved"
    elif status in ("REJECTED", "CANCELLED"):
        subject = f"Project Status Update ({order_code}) — '{project_title}'"
        headline = "Important Decision on Your Project Request"
    elif status == "COMPLETED":
        subject = f"Project Completed & Delivered ({order_code}) — '{project_title}'"
        headline = "Congratulations! Your Project Is Completed"
    else:
        subject = f"Project Update ({order_code}) — {status_label} ({progress_percent}%)"
        headline = f"Project Progress Update: {status_label}"

    extras = ""
    if reason_or_note:
        extras += f"<p style='margin: 12px 0; padding: 12px; background: #f8fafc; border-left: 4px solid #5e24e4; font-size: 13px; color: #334155;'>{escape(reason_or_note)}</p>"
    if github_repo_url:
        extras += f"<p style='margin: 6px 0; font-size: 13px;'><strong>GitHub Repository:</strong> {escape(github_repo_url)}</p>"
    if live_domain_url:
        extras += f"<p style='margin: 6px 0; font-size: 13px;'><strong>Live Domain:</strong> {escape(live_domain_url)}</p>"

    html_body = _render_branded_email(
        badge="Project Lifecycle Notification",
        title=headline,
        subtitle=f"{order_code} • {project_title} • {progress_percent}% Complete",
        body_html=f"""
        <p style="margin: 0 0 12px; font-size: 15px;">Hello <strong>{escape(full_name)}</strong>,</p>
        <p style="margin: 0 0 14px; font-size: 14px; color: #334155; line-height: 1.6;">
          Your project <strong>{escape(project_title)}</strong> status is now <strong>{escape(status_label)}</strong> ({progress_percent}% progress).
        </p>
        {extras}
        """,
        cta_url=f"{get_frontend_url()}/dashboard",
        cta_label="Open Student Dashboard",
    )
    text_body = f"Hello {full_name}, project {order_code} ('{project_title}') is now {status_label} ({progress_percent}%). {reason_or_note or ''} Dashboard: {get_frontend_url()}/dashboard"
    return dispatch_email(
        db,
        to_email=to_email,
        to_name=full_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        user_code=user_code,
    )


def send_invoice_payment_email(
    db: Session,
    *,
    to_email: str,
    full_name: str,
    user_code: str,
    invoice_number: str,
    order_code: str,
    project_title: str,
    payment_status: str,
    amount_paid: float,
    balance_due: float,
) -> EmailLog:
    subject = f"Payment & Invoice Update ({invoice_number}) — {payment_status}"
    html_body = _render_branded_email(
        badge="Billing & Invoice Notification",
        title=f"Invoice {invoice_number} — {payment_status}",
        subtitle=f"Order {order_code} • {project_title}",
        body_html=f"""
        <p style="margin: 0 0 12px; font-size: 15px;">Hello <strong>{escape(full_name)}</strong>,</p>
        <p style="font-size: 14px; color: #334155; line-height: 1.6;">
          Your billing status for <strong>{escape(project_title)}</strong> is updated to <strong>{escape(payment_status)}</strong>.
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; font-size: 13px; color: #334155;">
          <div>Amount Paid: <strong>&#8377;{amount_paid:,.0f}</strong></div>
          <div style="margin-top: 4px;">Remaining Balance: <strong>&#8377;{balance_due:,.0f}</strong></div>
        </div>
        """,
        cta_url=f"{get_frontend_url()}/dashboard",
        cta_label="Download PDF Invoice in Dashboard",
    )
    text_body = f"Hello {full_name}, Invoice {invoice_number} ({project_title}) status: {payment_status}. Paid: INR {amount_paid:,.0f}, Balance: INR {balance_due:,.0f}."
    return dispatch_email(
        db,
        to_email=to_email,
        to_name=full_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        user_code=user_code,
    )


def send_admin_mfa_code_email(
    db: Session,
    *,
    to_email: str,
    full_name: str,
    code: str,
) -> EmailLog:
    subject = f"StudentForge Admin MFA Security Code: {code}"
    html_body = _render_branded_email(
        badge="Administrator Multi-Factor Auth",
        title="One-Time Security Verification Code",
        subtitle="Valid for 5 minutes • Never share this code",
        body_html=f"""
        <p style="margin: 0 0 14px; font-size: 15px;">Hello <strong>{escape(full_name)}</strong>,</p>
        <p style="font-size: 14px; color: #334155;">Enter the 6-digit security code below to complete sign-in to the Administration Portal:</p>
        <div style="margin: 16px 0; background: #0f0a2b; color: #ffffff; border-radius: 10px; padding: 18px; text-align: center; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.25em;">
          {escape(code)}
        </div>
        """,
    )
    text_body = f"Your StudentForge Administrator MFA verification code is: {code} (valid for 5 minutes)."
    return dispatch_email(
        db,
        to_email=to_email,
        to_name=full_name,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
    )
