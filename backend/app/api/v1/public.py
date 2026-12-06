from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.models import (
    ContactInquiry,
    Developer,
    FAQ,
    Package,
    ShowcaseProject,
    SiteSetting,
)
from app.db.session import get_db
from app.schemas.schemas import ContactInquiryBody
from app.services.email_service import send_contact_inquiry_emails

router = APIRouter(prefix="/public", tags=["Public Website"])


def serialize_package(pkg: Package) -> dict:
    return {
        "id": pkg.id,
        "slug": pkg.slug,
        "name": pkg.name,
        "tagline": pkg.tagline,
        "description": pkg.description,
        "price_inr": float(pkg.price_inr),
        "duration_days": pkg.duration_days,
        "max_team_size": pkg.max_team_size,
        "badge": pkg.badge,
        "is_popular": pkg.is_popular,
        "is_active": pkg.is_active,
        "sort_order": pkg.sort_order,
        "features": pkg.features or [],
        "deliverables": pkg.deliverables or [],
    }


def serialize_showcase(item: ShowcaseProject) -> dict:
    return {
        "id": item.id,
        "slug": item.slug,
        "title": item.title,
        "short_summary": item.short_summary,
        "full_description": item.full_description,
        "category": item.category,
        "academic_level": item.academic_level,
        "client_college": item.client_college,
        "batch_year": item.batch_year,
        "completion_days": item.completion_days,
        "tech_stack": item.tech_stack or [],
        "features": item.features or [],
        "deliverables": item.deliverables or [],
        "metrics_highlight": item.metrics_highlight,
        "live_preview_url": item.live_preview_url,
        "repo_preview_note": item.repo_preview_note,
        "cover_theme": item.cover_theme,
        "is_featured": item.is_featured,
        "is_published": item.is_published,
        "sort_order": item.sort_order,
    }


def serialize_settings(s: Optional[SiteSetting]) -> Optional[dict]:
    if not s:
        return None
    return {
        "id": s.id,
        "company_name": s.company_name,
        "tagline": s.tagline,
        "hero_title": s.hero_title,
        "hero_subtitle": s.hero_subtitle,
        "hero_cta_label": s.hero_cta_label,
        "about_headline": s.about_headline,
        "about_mission": s.about_mission,
        "about_vision": s.about_vision,
        "about_story": s.about_story,
        "founder_name": s.founder_name,
        "founder_title": s.founder_title,
        "founder_bio": s.founder_bio,
        "founder_education": s.founder_education,
        "founder_experience": s.founder_experience,
        "founder_quote": s.founder_quote,
        "founder_email": s.founder_email,
        "founder_phone": s.founder_phone,
        "founder_linkedin": s.founder_linkedin,
        "founder_github": s.founder_github,
        "founder_portfolio": getattr(s, "founder_portfolio", "") or "",
        "company_email": s.company_email,
        "company_phone": s.company_phone,
        "company_address": s.company_address,
        "stats_projects_delivered": s.stats_projects_delivered,
        "stats_institutions_served": s.stats_institutions_served,
        "stats_on_time_rate": s.stats_on_time_rate,
        "stats_mentor_count": s.stats_mentor_count,
    }


@router.get("/site")
def get_public_site(db: Session = Depends(get_db)):
    settings = db.query(SiteSetting).filter(SiteSetting.id == "main").first()
    packages = (
        db.query(Package)
        .filter(Package.is_active == True)  # noqa: E712
        .order_by(Package.sort_order.asc())
        .all()
    )
    showcase = (
        db.query(ShowcaseProject)
        .filter(ShowcaseProject.is_published == True)  # noqa: E712
        .order_by(ShowcaseProject.is_featured.desc(), ShowcaseProject.sort_order.asc())
        .all()
    )
    developers = (
        db.query(Developer)
        .filter(Developer.is_active == True)  # noqa: E712
        .order_by(Developer.created_at.asc())
        .all()
    )
    faqs = (
        db.query(FAQ)
        .filter(FAQ.is_published == True)  # noqa: E712
        .order_by(FAQ.sort_order.asc())
        .all()
    )

    return {
        "settings": serialize_settings(settings),
        "packages": [serialize_package(p) for p in packages],
        "showcase_projects": [serialize_showcase(s) for s in showcase],
        "developers": [
            {
                "id": d.id,
                "name": d.name,
                "role": d.role,
                "specialization": d.specialization,
                "experience_years": d.experience_years,
                "bio": d.bio,
            }
            for d in developers
        ],
        "faqs": [
            {"id": f.id, "question": f.question, "answer": f.answer}
            for f in faqs
        ],
    }


@router.get("/packages")
def get_packages(db: Session = Depends(get_db)):
    packages = (
        db.query(Package)
        .filter(Package.is_active == True)  # noqa: E712
        .order_by(Package.sort_order.asc())
        .all()
    )
    return {"packages": [serialize_package(p) for p in packages]}


@router.get("/showcase")
def get_showcase_list(
    category: Optional[str] = None,
    level: Optional[str] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(ShowcaseProject).filter(ShowcaseProject.is_published == True)  # noqa: E712
    if category and category != "ALL":
        query = query.filter(ShowcaseProject.category == category)
    if level and level != "ALL":
        query = query.filter(ShowcaseProject.academic_level == level)

    items = query.order_by(
        ShowcaseProject.is_featured.desc(), ShowcaseProject.sort_order.asc()
    ).all()

    if q:
        needle = q.strip().lower()
        items = [
            item
            for item in items
            if needle in item.title.lower()
            or needle in item.short_summary.lower()
            or needle in " ".join(item.tech_stack or []).lower()
        ]

    return {"projects": [serialize_showcase(i) for i in items]}


@router.get("/showcase/{slug}")
def get_showcase_detail(slug: str, db: Session = Depends(get_db)):
    item = (
        db.query(ShowcaseProject)
        .filter(ShowcaseProject.slug == slug, ShowcaseProject.is_published == True)  # noqa: E712
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Showcase project not found.")
    return {"project": serialize_showcase(item)}


@router.post("/contact")
def submit_contact_inquiry(payload: ContactInquiryBody, db: Session = Depends(get_db)):
    inquiry = ContactInquiry(
        name=payload.name.strip(),
        email=payload.email.lower(),
        phone=payload.phone.strip() if payload.phone else None,
        academic_level=payload.academic_level.strip() if payload.academic_level else None,
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        status="NEW",
    )
    db.add(inquiry)
    db.flush()
    visitor_log, admin_log = send_contact_inquiry_emails(
        db,
        name=inquiry.name,
        email=inquiry.email,
        phone=inquiry.phone,
        academic_level=inquiry.academic_level,
        subject_line=inquiry.subject,
        message=inquiry.message,
    )
    db.commit()
    db.refresh(inquiry)
    return {
        "success": True,
        "inquiry_id": inquiry.id,
        "email_status": visitor_log.status,
        "admin_alert_status": admin_log.status,
    }
