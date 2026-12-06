import uuid
from datetime import datetime, timezone
from typing import Any, List, Optional

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

JsonCol = JSON().with_variant(JSONB(), "postgresql")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    user_code: Mapped[str] = mapped_column(Text, unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False, index=True)
    password_hash: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    role: Mapped[str] = mapped_column(Text, nullable=False, default="STUDENT", index=True)
    full_name: Mapped[str] = mapped_column(Text, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    college: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    degree_program: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    semester: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    mfa_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    mfa_secret: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    mfa_email_code_hash: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    mfa_email_code_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    password_set_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    setup_tokens: Mapped[List["PasswordSetupToken"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    projects_owned: Mapped[List["ProjectRequest"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    team_memberships: Mapped[List["TeamMember"]] = relationship(
        back_populates="user",
        foreign_keys="TeamMember.user_id",
    )
    invoices: Mapped[List["Invoice"]] = relationship(back_populates="student", cascade="all, delete-orphan")
    notifications: Mapped[List["Notification"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    notification_reads: Mapped[List["NotificationRead"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class PasswordSetupToken(Base):
    __tablename__ = "password_setup_tokens"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    token_hash: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    user: Mapped["User"] = relationship(back_populates="setup_tokens")


class Package(Base):
    __tablename__ = "packages"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    tagline: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    price_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False, default=14)
    max_team_size: Mapped[int] = mapped_column(Integer, nullable=False, default=4)
    badge: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_popular: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    features: Mapped[List[str]] = mapped_column(JsonCol, nullable=False, default=list)
    deliverables: Mapped[List[str]] = mapped_column(JsonCol, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    projects: Mapped[List["ProjectRequest"]] = relationship(back_populates="package")


class Developer(Base):
    __tablename__ = "developers"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    user_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    specialization: Mapped[str] = mapped_column(Text, nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    phone: Mapped[str] = mapped_column(Text, nullable=False)
    experience_years: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    bio: Mapped[str] = mapped_column(Text, nullable=False)
    github_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    linkedin_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    projects: Mapped[List["ProjectRequest"]] = relationship(back_populates="developer")


class ProjectRequest(Base):
    __tablename__ = "project_requests"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    order_code: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    student_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    package_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("packages.id", ondelete="RESTRICT"), nullable=False, index=True)
    developer_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("developers.id", ondelete="SET NULL"), nullable=True, index=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(Text, nullable=False)
    academic_level: Mapped[str] = mapped_column(Text, nullable=False)
    tech_stack: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    features_requested: Mapped[str] = mapped_column(Text, nullable=False, default="")
    target_deadline: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    preferred_domain: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="SUBMITTED", index=True)
    progress_percent: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    payment_status: Mapped[str] = mapped_column(Text, nullable=False, default="PAID")
    github_repo_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    github_branch: Mapped[Optional[str]] = mapped_column(Text, nullable=True, default="main")
    live_domain_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    hosting_provider: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    domain_expiry_info: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    docs_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    demo_video_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    resource_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    student: Mapped["User"] = relationship(back_populates="projects_owned")
    package: Mapped["Package"] = relationship(back_populates="projects")
    developer: Mapped[Optional["Developer"]] = relationship(back_populates="projects")
    milestones: Mapped[List["ProjectMilestone"]] = relationship(back_populates="project", cascade="all, delete-orphan", order_by="ProjectMilestone.sort_order")
    team_members: Mapped[List["TeamMember"]] = relationship(back_populates="project", cascade="all, delete-orphan", order_by="TeamMember.created_at")
    invoices: Mapped[List["Invoice"]] = relationship(back_populates="project", cascade="all, delete-orphan")
    documents: Mapped[List["ProjectDocument"]] = relationship(back_populates="project", cascade="all, delete-orphan", order_by="ProjectDocument.created_at.desc()")
    notifications: Mapped[List["Notification"]] = relationship(back_populates="project", cascade="all, delete-orphan")


class ProjectMilestone(Base):
    __tablename__ = "project_milestones"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    project_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("project_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    status: Mapped[str] = mapped_column(Text, nullable=False, default="PENDING")
    due_date: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    project: Mapped["ProjectRequest"] = relationship(back_populates="milestones")


class TeamMember(Base):
    __tablename__ = "team_members"
    __table_args__ = (UniqueConstraint("project_id", "email", name="uq_team_member_project_email"),)

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    project_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("project_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(Text, nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    role_in_team: Mapped[str] = mapped_column(Text, nullable=False, default="Co-Developer")
    roll_number: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    added_by_user_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    project: Mapped["ProjectRequest"] = relationship(back_populates="team_members")
    user: Mapped[Optional["User"]] = relationship(back_populates="team_memberships", foreign_keys=[user_id])


class Invoice(Base):
    __tablename__ = "invoices"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    invoice_number: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    project_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("project_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subtotal_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    gst_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    total_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    amount_paid_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    balance_due_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="PAID")
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    project: Mapped["ProjectRequest"] = relationship(back_populates="invoices")
    student: Mapped["User"] = relationship(back_populates="invoices")
    payments: Mapped[List["Payment"]] = relationship(back_populates="invoice", cascade="all, delete-orphan")


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    invoice_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("project_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    transaction_ref: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    payment_method: Mapped[str] = mapped_column(Text, nullable=False)
    amount_inr: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="SUCCESS")
    paid_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    invoice: Mapped["Invoice"] = relationship(back_populates="payments")


class ProjectDocument(Base):
    __tablename__ = "project_documents"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    project_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("project_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_user_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    doc_type: Mapped[str] = mapped_column(Text, nullable=False, default="OTHER")
    file_name: Mapped[str] = mapped_column(Text, nullable=False)
    mime_type: Mapped[str] = mapped_column(Text, nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    storage_backend: Mapped[str] = mapped_column(Text, nullable=False, default="LOCAL")
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    project: Mapped["ProjectRequest"] = relationship(back_populates="documents")


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    type: Mapped[str] = mapped_column(Text, nullable=False, default="UPDATE")
    scope: Mapped[str] = mapped_column(Text, nullable=False, default="PROJECT", index=True)
    project_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("project_requests.id", ondelete="CASCADE"), nullable=True, index=True)
    user_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    created_by_name: Mapped[str] = mapped_column(Text, nullable=False, default="StudentForge Team")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    project: Mapped[Optional["ProjectRequest"]] = relationship(back_populates="notifications")
    user: Mapped[Optional["User"]] = relationship(back_populates="notifications")
    reads: Mapped[List["NotificationRead"]] = relationship(back_populates="notification", cascade="all, delete-orphan")


class NotificationRead(Base):
    __tablename__ = "notification_reads"
    __table_args__ = (UniqueConstraint("notification_id", "user_id", name="uq_notification_read_user"),)

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    notification_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("notifications.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[str] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    read_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    notification: Mapped["Notification"] = relationship(back_populates="reads")
    user: Mapped["User"] = relationship(back_populates="notification_reads")


class ShowcaseProject(Base):
    __tablename__ = "showcase_projects"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    slug: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    short_summary: Mapped[str] = mapped_column(Text, nullable=False)
    full_description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(Text, nullable=False)
    academic_level: Mapped[str] = mapped_column(Text, nullable=False)
    client_college: Mapped[str] = mapped_column(Text, nullable=False)
    batch_year: Mapped[str] = mapped_column(Text, nullable=False, default="2025-26")
    completion_days: Mapped[int] = mapped_column(Integer, nullable=False, default=21)
    tech_stack: Mapped[List[str]] = mapped_column(JsonCol, nullable=False, default=list)
    features: Mapped[List[str]] = mapped_column(JsonCol, nullable=False, default=list)
    deliverables: Mapped[List[str]] = mapped_column(JsonCol, nullable=False, default=list)
    metrics_highlight: Mapped[str] = mapped_column(Text, nullable=False)
    live_preview_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    repo_preview_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    cover_theme: Mapped[str] = mapped_column(Text, nullable=False, default="violet")
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class SiteSetting(Base):
    __tablename__ = "site_settings"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    company_name: Mapped[str] = mapped_column(Text, nullable=False)
    tagline: Mapped[str] = mapped_column(Text, nullable=False)
    hero_title: Mapped[str] = mapped_column(Text, nullable=False)
    hero_subtitle: Mapped[str] = mapped_column(Text, nullable=False)
    hero_cta_label: Mapped[str] = mapped_column(Text, nullable=False)
    about_headline: Mapped[str] = mapped_column(Text, nullable=False)
    about_mission: Mapped[str] = mapped_column(Text, nullable=False)
    about_vision: Mapped[str] = mapped_column(Text, nullable=False)
    about_story: Mapped[str] = mapped_column(Text, nullable=False)
    founder_name: Mapped[str] = mapped_column(Text, nullable=False)
    founder_title: Mapped[str] = mapped_column(Text, nullable=False)
    founder_bio: Mapped[str] = mapped_column(Text, nullable=False)
    founder_education: Mapped[str] = mapped_column(Text, nullable=False)
    founder_experience: Mapped[str] = mapped_column(Text, nullable=False)
    founder_quote: Mapped[str] = mapped_column(Text, nullable=False)
    founder_email: Mapped[str] = mapped_column(Text, nullable=False)
    founder_phone: Mapped[str] = mapped_column(Text, nullable=False)
    founder_linkedin: Mapped[str] = mapped_column(Text, nullable=False, default="")
    founder_github: Mapped[str] = mapped_column(Text, nullable=False, default="")
    founder_portfolio: Mapped[str] = mapped_column(Text, nullable=False, default="")
    company_email: Mapped[str] = mapped_column(Text, nullable=False)
    company_phone: Mapped[str] = mapped_column(Text, nullable=False)
    company_address: Mapped[str] = mapped_column(Text, nullable=False)
    stats_projects_delivered: Mapped[str] = mapped_column(Text, nullable=False)
    stats_institutions_served: Mapped[str] = mapped_column(Text, nullable=False)
    stats_on_time_rate: Mapped[str] = mapped_column(Text, nullable=False)
    stats_mentor_count: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class FAQ(Base):
    __tablename__ = "faqs"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class ContactInquiry(Base):
    __tablename__ = "contact_inquiries"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    academic_level: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    subject: Mapped[str] = mapped_column(Text, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="NEW")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class EmailLog(Base):
    __tablename__ = "email_logs"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    to_email: Mapped[str] = mapped_column(Text, nullable=False)
    to_name: Mapped[str] = mapped_column(Text, nullable=False)
    subject: Mapped[str] = mapped_column(Text, nullable=False)
    html_body: Mapped[str] = mapped_column(Text, nullable=False)
    text_body: Mapped[str] = mapped_column(Text, nullable=False)
    setup_link: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    user_code: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="QUEUED_LOCAL")
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(Uuid(as_uuid=False), primary_key=True, default=new_uuid)
    actor_user_id: Mapped[Optional[str]] = mapped_column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_email: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    action: Mapped[str] = mapped_column(Text, nullable=False)
    resource_type: Mapped[str] = mapped_column(Text, nullable=False)
    resource_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    details: Mapped[dict[str, Any]] = mapped_column(JsonCol, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class AuthRateLimit(Base):
    __tablename__ = "auth_rate_limits"

    key: Mapped[str] = mapped_column(String(255), primary_key=True)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    window_started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
