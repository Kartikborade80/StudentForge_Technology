from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=2)
    password: str = Field(min_length=1)


class SetupPasswordRequest(BaseModel):
    token: str = Field(min_length=8)
    password: str = Field(min_length=8, max_length=128)


class ResetRequestBody(BaseModel):
    identifier: str = Field(min_length=2)


class AdminMfaVerifyBody(BaseModel):
    challenge_token: str = Field(min_length=10)
    code: str = Field(min_length=6, max_length=8)


class AdminMfaEmailOtpBody(BaseModel):
    challenge_token: str = Field(min_length=10)


class StudentProfileUpdateBody(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2)
    phone: Optional[str] = None
    college: Optional[str] = None
    degree_program: Optional[str] = None
    semester: Optional[str] = None


class ChangePasswordBody(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class ProjectDecisionBody(BaseModel):
    decision: str  # APPROVED | REJECTED
    reason: Optional[str] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)


class TeamMemberInput(BaseModel):
    full_name: str = ""
    email: str = ""
    phone: Optional[str] = None
    role_in_team: str = "Co-Developer"
    roll_number: Optional[str] = None


class ProjectSubmitRequest(BaseModel):
    package_id: Optional[str] = None
    coupon_code: Optional[str] = None
    payment_plan: str = "FULL"  # FULL | DEPOSIT_50 | COUPON_FREE
    payment_method: str = "UPI / Instant Academic Pay"
    full_name: str = Field(min_length=2)
    email: EmailStr
    phone: str = Field(min_length=5)
    college: str = Field(min_length=2)
    degree_program: str = Field(min_length=2)
    semester: Optional[str] = None
    title: str = Field(min_length=3)
    category: str = Field(min_length=2)
    academic_level: str = Field(min_length=2)
    tech_stack: str = Field(min_length=2)
    description: str = Field(min_length=5)
    features_requested: str = ""
    target_deadline: Optional[str] = None
    preferred_domain: Optional[str] = None
    team_members: List[TeamMemberInput] = Field(default_factory=list)


class AddTeamMemberBody(BaseModel):
    project_id: str
    full_name: str = Field(min_length=2)
    email: EmailStr
    phone: Optional[str] = None
    role_in_team: str = "Co-Developer"
    roll_number: Optional[str] = None


class UpdateTeamMemberBody(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    role_in_team: Optional[str] = None
    roll_number: Optional[str] = None


class MarkNotificationsReadBody(BaseModel):
    notification_ids: List[str]


class ContactInquiryBody(BaseModel):
    name: str = Field(min_length=2)
    email: EmailStr
    phone: Optional[str] = None
    academic_level: Optional[str] = None
    subject: str = Field(min_length=2)
    message: str = Field(min_length=4)


class AdminProjectUpdateBody(BaseModel):
    status: Optional[str] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    developer_id: Optional[str] = None
    payment_status: Optional[str] = None
    github_repo_url: Optional[str] = None
    github_branch: Optional[str] = None
    live_domain_url: Optional[str] = None
    hosting_provider: Optional[str] = None
    domain_expiry_info: Optional[str] = None
    docs_url: Optional[str] = None
    demo_video_url: Optional[str] = None
    resource_notes: Optional[str] = None
    target_deadline: Optional[str] = None
    notify_team: bool = False


class MilestoneCreateBody(BaseModel):
    title: str = Field(min_length=2)
    description: str = ""
    status: str = "PENDING"
    due_date: Optional[str] = None
    notes: Optional[str] = None


class MilestoneUpdateBody(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[str] = None
    notes: Optional[str] = None


class DeveloperBody(BaseModel):
    name: str = Field(min_length=2)
    role: str = Field(min_length=2)
    specialization: str = "Full-Stack Engineering"
    email: EmailStr
    phone: str = Field(min_length=5)
    experience_years: int = Field(default=3, ge=0)
    bio: str = "Assigned StudentForge Technology mentor."
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    is_active: bool = True


class DeveloperPatchBody(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    specialization: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    experience_years: Optional[int] = Field(default=None, ge=0)
    bio: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    is_active: Optional[bool] = None


class PackageBody(BaseModel):
    name: str = Field(min_length=2)
    tagline: str = Field(min_length=2)
    description: str = ""
    price_inr: float = Field(gt=0)
    duration_days: int = Field(default=14, gt=0)
    max_team_size: int = Field(default=4, gt=0)
    badge: Optional[str] = None
    is_popular: bool = False
    is_active: bool = True
    sort_order: int = 0
    features: List[str] = Field(default_factory=list)
    deliverables: List[str] = Field(default_factory=list)


class PackagePatchBody(BaseModel):
    name: Optional[str] = None
    tagline: Optional[str] = None
    description: Optional[str] = None
    price_inr: Optional[float] = Field(default=None, gt=0)
    duration_days: Optional[int] = Field(default=None, gt=0)
    max_team_size: Optional[int] = Field(default=None, gt=0)
    badge: Optional[str] = None
    is_popular: Optional[bool] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None
    features: Optional[List[str]] = None
    deliverables: Optional[List[str]] = None


class NotificationCreateBody(BaseModel):
    title: str = Field(min_length=2)
    message: str = Field(min_length=2)
    type: str = "UPDATE"
    scope: str = "PROJECT"
    project_id: Optional[str] = None
    user_id: Optional[str] = None
    created_by_name: Optional[str] = None


class ShowcaseBody(BaseModel):
    title: str = Field(min_length=2)
    short_summary: str = Field(min_length=4)
    full_description: str = ""
    category: str = "Web Application"
    academic_level: str = "B.E. / B.Tech"
    client_college: str = Field(min_length=2)
    batch_year: str = "2025-26"
    completion_days: int = Field(default=21, gt=0)
    metrics_highlight: str = "Production Live"
    live_preview_url: Optional[str] = None
    repo_preview_note: Optional[str] = None
    cover_theme: str = "violet"
    is_featured: bool = False
    is_published: bool = True
    tech_stack: List[str] = Field(default_factory=list)
    features: List[str] = Field(default_factory=list)
    deliverables: List[str] = Field(default_factory=list)


class ShowcasePatchBody(BaseModel):
    title: Optional[str] = None
    short_summary: Optional[str] = None
    full_description: Optional[str] = None
    category: Optional[str] = None
    academic_level: Optional[str] = None
    client_college: Optional[str] = None
    batch_year: Optional[str] = None
    completion_days: Optional[int] = None
    metrics_highlight: Optional[str] = None
    live_preview_url: Optional[str] = None
    repo_preview_note: Optional[str] = None
    cover_theme: Optional[str] = None
    is_featured: Optional[bool] = None
    is_published: Optional[bool] = None
    tech_stack: Optional[List[str]] = None
    features: Optional[List[str]] = None
    deliverables: Optional[List[str]] = None


class StudentPatchBody(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    college: Optional[str] = None
    degree_program: Optional[str] = None
    semester: Optional[str] = None
    is_active: Optional[bool] = None


class SiteSettingPatchBody(BaseModel):
    company_name: Optional[str] = None
    tagline: Optional[str] = None
    hero_title: Optional[str] = None
    hero_subtitle: Optional[str] = None
    hero_cta_label: Optional[str] = None
    about_headline: Optional[str] = None
    about_mission: Optional[str] = None
    about_vision: Optional[str] = None
    about_story: Optional[str] = None
    founder_name: Optional[str] = None
    founder_title: Optional[str] = None
    founder_bio: Optional[str] = None
    founder_education: Optional[str] = None
    founder_experience: Optional[str] = None
    founder_quote: Optional[str] = None
    founder_email: Optional[str] = None
    founder_phone: Optional[str] = None
    founder_linkedin: Optional[str] = None
    founder_github: Optional[str] = None
    founder_portfolio: Optional[str] = None
    company_email: Optional[str] = None
    company_phone: Optional[str] = None
    company_address: Optional[str] = None
    stats_projects_delivered: Optional[str] = None
    stats_institutions_served: Optional[str] = None
    stats_on_time_rate: Optional[str] = None
    stats_mentor_count: Optional[str] = None


class InquiryStatusBody(BaseModel):
    status: str


class FAQBody(BaseModel):
    question: str = Field(min_length=3)
    answer: str = Field(min_length=3)
    sort_order: int = 0
    is_published: bool = True
