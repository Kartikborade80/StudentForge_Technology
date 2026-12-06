import csv
from datetime import datetime, timezone
from io import StringIO
import re
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.security import require_admin
from app.db.models import (
    AuditLog,
    ContactInquiry,
    Developer,
    EmailLog,
    FAQ,
    Invoice,
    Notification,
    Package,
    ProjectMilestone,
    ProjectRequest,
    ShowcaseProject,
    SiteSetting,
    TeamMember,
    User,
)
from app.db.session import get_db
from app.schemas.schemas import (
    AdminProjectUpdateBody,
    DeveloperBody,
    DeveloperPatchBody,
    FAQBody,
    InquiryStatusBody,
    MilestoneCreateBody,
    MilestoneUpdateBody,
    NotificationCreateBody,
    PackageBody,
    PackagePatchBody,
    ProjectDecisionBody,
    ShowcaseBody,
    ShowcasePatchBody,
    SiteSettingPatchBody,
    StudentPatchBody,
)
from app.api.v1.public import serialize_package, serialize_settings, serialize_showcase
from app.api.v1.student import serialize_project_for_dashboard
from app.services.auth_service import create_password_setup_token
from app.services.email_service import (
    retry_email_log,
    send_invoice_payment_email,
    send_password_reset_email,
    send_project_status_email,
)

router = APIRouter(prefix="/admin", tags=["Administrator Control Center"])


def _slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")


def _record_audit(
    db: Session,
    admin: User,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    details: dict | None = None,
) -> None:
    db.add(
        AuditLog(
            actor_user_id=admin.id,
            actor_email=admin.email,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details or {},
        )
    )


@router.get("/overview")
def get_admin_overview(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    projects = (
        db.query(ProjectRequest)
        .options(
            joinedload(ProjectRequest.student),
            joinedload(ProjectRequest.package),
            joinedload(ProjectRequest.developer),
            joinedload(ProjectRequest.milestones),
            joinedload(ProjectRequest.team_members).joinedload(TeamMember.user),
            joinedload(ProjectRequest.invoices),
            joinedload(ProjectRequest.documents),
        )
        .order_by(ProjectRequest.created_at.desc())
        .all()
    )
    students = (
        db.query(User)
        .options(
            selectinload(User.projects_owned),
            selectinload(User.team_memberships),
        )
        .filter(User.role.in_(["STUDENT", "TEAM_MEMBER"]))
        .order_by(User.created_at.desc())
        .all()
    )
    developers = (
        db.query(Developer)
        .options(selectinload(Developer.projects))
        .order_by(Developer.created_at.asc())
        .all()
    )
    packages = (
        db.query(Package)
        .options(selectinload(Package.projects))
        .order_by(Package.sort_order.asc())
        .all()
    )
    showcase = db.query(ShowcaseProject).order_by(ShowcaseProject.sort_order.asc()).all()
    notifications = (
        db.query(Notification)
        .options(joinedload(Notification.project), joinedload(Notification.user))
        .order_by(Notification.created_at.desc())
        .all()
    )
    site_settings = db.query(SiteSetting).filter(SiteSetting.id == "main").first()
    inquiries = db.query(ContactInquiry).order_by(ContactInquiry.created_at.desc()).all()
    invoices = db.query(Invoice).order_by(Invoice.issued_at.desc()).all()
    email_logs = db.query(EmailLog).order_by(EmailLog.created_at.desc()).limit(50).all()
    audit_logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(80).all()
    faqs = db.query(FAQ).order_by(FAQ.sort_order.asc()).all()

    total_revenue = sum(float(inv.amount_paid_inr) for inv in invoices)
    by_status: dict[str, int] = {}
    by_level: dict[str, int] = {}
    for p in projects:
        by_status[p.status] = by_status.get(p.status, 0) + 1
        by_level[p.academic_level] = by_level.get(p.academic_level, 0) + 1

    return {
        "admin": {
            "id": admin.id,
            "user_code": admin.user_code,
            "full_name": admin.full_name,
            "email": admin.email,
        },
        "stats": {
            "total_projects": len(projects),
            "active_projects": sum(1 for p in projects if p.status not in ("COMPLETED", "ON_HOLD")),
            "completed_projects": sum(1 for p in projects if p.status == "COMPLETED"),
            "total_students": len(students),
            "total_revenue": total_revenue,
            "new_inquiries": sum(1 for i in inquiries if i.status == "NEW"),
            "published_showcase": sum(1 for s in showcase if s.is_published),
            "by_status": by_status,
            "by_level": by_level,
        },
        "projects": [serialize_project_for_dashboard(p) for p in projects],
        "students": [
            {
                "id": s.id,
                "user_code": s.user_code,
                "email": s.email,
                "role": s.role,
                "full_name": s.full_name,
                "phone": s.phone,
                "college": s.college,
                "degree_program": s.degree_program,
                "semester": s.semester,
                "is_active": s.is_active,
                "password_set_at": s.password_set_at.isoformat() if s.password_set_at else None,
                "created_at": s.created_at.isoformat(),
                "projects_owned_count": len(s.projects_owned),
                "team_memberships_count": len(s.team_memberships),
            }
            for s in students
        ],
        "developers": [
            {
                "id": d.id,
                "name": d.name,
                "role": d.role,
                "specialization": d.specialization,
                "email": d.email,
                "phone": d.phone,
                "experience_years": d.experience_years,
                "bio": d.bio,
                "github_url": d.github_url,
                "linkedin_url": d.linkedin_url,
                "is_active": d.is_active,
                "assigned_count": len(d.projects),
            }
            for d in developers
        ],
        "packages": [
            {**serialize_package(pkg), "orders_count": len(pkg.projects)}
            for pkg in packages
        ],
        "showcase_projects": [serialize_showcase(s) for s in showcase],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "scope": n.scope,
                "created_by_name": n.created_by_name,
                "created_at": n.created_at.isoformat(),
                "project": (
                    {"id": n.project.id, "title": n.project.title, "order_code": n.project.order_code}
                    if n.project
                    else None
                ),
                "user": (
                    {"id": n.user.id, "full_name": n.user.full_name, "user_code": n.user.user_code}
                    if n.user
                    else None
                ),
            }
            for n in notifications
        ],
        "site_settings": serialize_settings(site_settings),
        "faqs": [
            {
                "id": f.id,
                "question": f.question,
                "answer": f.answer,
                "sort_order": f.sort_order,
                "is_published": f.is_published,
            }
            for f in faqs
        ],
        "inquiries": [
            {
                "id": i.id,
                "name": i.name,
                "email": i.email,
                "phone": i.phone,
                "academic_level": i.academic_level,
                "subject": i.subject,
                "message": i.message,
                "status": i.status,
                "created_at": i.created_at.isoformat(),
            }
            for i in inquiries
        ],
        "email_logs": [
            {
                "id": e.id,
                "to_email": e.to_email,
                "to_name": e.to_name,
                "subject": e.subject,
                "setup_link": e.setup_link,
                "user_code": e.user_code,
                "status": e.status,
                "error_message": e.error_message,
                "created_at": e.created_at.isoformat(),
            }
            for e in email_logs
        ],
        "audit_logs": [
            {
                "id": a.id,
                "actor_email": a.actor_email,
                "action": a.action,
                "resource_type": a.resource_type,
                "resource_id": a.resource_id,
                "details": a.details or {},
                "created_at": a.created_at.isoformat(),
            }
            for a in audit_logs
        ],
    }


@router.get("/reports/projects.csv")
def export_projects_csv(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    projects = (
        db.query(ProjectRequest)
        .options(
            joinedload(ProjectRequest.student),
            joinedload(ProjectRequest.package),
            joinedload(ProjectRequest.developer),
        )
        .order_by(ProjectRequest.created_at.desc())
        .all()
    )

    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "Order Code",
        "Student ID",
        "Lead Student",
        "Email",
        "College",
        "Project Title",
        "Category",
        "Academic Level",
        "Package",
        "Developer",
        "Status",
        "Progress %",
        "Payment Status",
        "GitHub URL",
        "Live Domain",
        "Created At",
    ])
    for p in projects:
        writer.writerow([
            p.order_code,
            p.student.user_code,
            p.student.full_name,
            p.student.email,
            p.student.college or "",
            p.title,
            p.category,
            p.academic_level,
            p.package.name,
            p.developer.name if p.developer else "Unassigned",
            p.status,
            p.progress_percent,
            p.payment_status,
            p.github_repo_url or "",
            p.live_domain_url or "",
            p.created_at.isoformat(),
        ])

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="studentforge_projects_report.csv"'},
    )


@router.patch("/projects/{project_id}")
def update_project(
    project_id: str,
    payload: AdminProjectUpdateBody,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    proj = (
        db.query(ProjectRequest)
        .options(
            joinedload(ProjectRequest.student),
            joinedload(ProjectRequest.invoices),
        )
        .filter(ProjectRequest.id == project_id)
        .first()
    )
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")

    prev_status = proj.status
    prev_payment_status = proj.payment_status

    if payload.status is not None:
        proj.status = payload.status
    if payload.progress_percent is not None:
        proj.progress_percent = payload.progress_percent
    if payload.developer_id is not None:
        proj.developer_id = payload.developer_id or None
    if payload.payment_status is not None:
        proj.payment_status = payload.payment_status
        for inv in proj.invoices:
            inv.status = payload.payment_status
            if payload.payment_status == "PAID":
                inv.amount_paid_inr = inv.total_inr
                inv.balance_due_inr = 0.0
    if payload.github_repo_url is not None:
        proj.github_repo_url = payload.github_repo_url.strip() or None
    if payload.github_branch is not None:
        proj.github_branch = payload.github_branch.strip() or "main"
    if payload.live_domain_url is not None:
        proj.live_domain_url = payload.live_domain_url.strip() or None
    if payload.hosting_provider is not None:
        proj.hosting_provider = payload.hosting_provider.strip() or None
    if payload.domain_expiry_info is not None:
        proj.domain_expiry_info = payload.domain_expiry_info.strip() or None
    if payload.docs_url is not None:
        proj.docs_url = payload.docs_url.strip() or None
    if payload.demo_video_url is not None:
        proj.demo_video_url = payload.demo_video_url.strip() or None
    if payload.resource_notes is not None:
        proj.resource_notes = payload.resource_notes.strip() or None
    if payload.target_deadline is not None:
        proj.target_deadline = payload.target_deadline.strip() or None

    status_changed = payload.status is not None and payload.status != prev_status
    payment_changed = payload.payment_status is not None and payload.payment_status != prev_payment_status

    if payload.notify_team or status_changed:
        db.add(
            Notification(
                title=f"Project Update: {proj.title}",
                message=(
                    f"Status updated to '{proj.status.replace('_', ' ')}' ({proj.progress_percent}% complete). "
                    "Check your dashboard for updated repos, live domain, or developer notes."
                ),
                type="UPDATE",
                scope="PROJECT",
                project_id=proj.id,
                created_by_name="StudentForge Engineering",
            )
        )
        send_project_status_email(
            db,
            to_email=proj.student.email,
            full_name=proj.student.full_name,
            user_code=proj.student.user_code,
            order_code=proj.order_code,
            project_title=proj.title,
            status=proj.status,
            progress_percent=proj.progress_percent,
            reason_or_note=proj.resource_notes,
            github_repo_url=proj.github_repo_url,
            live_domain_url=proj.live_domain_url,
        )

    if payment_changed and proj.invoices:
        inv = proj.invoices[0]
        send_invoice_payment_email(
            db,
            to_email=proj.student.email,
            full_name=proj.student.full_name,
            user_code=proj.student.user_code,
            invoice_number=inv.invoice_number,
            order_code=proj.order_code,
            project_title=proj.title,
            payment_status=proj.payment_status,
            amount_paid=float(inv.amount_paid_inr),
            balance_due=float(inv.balance_due_inr),
        )

    _record_audit(db, admin, "UPDATE_PROJECT", "project_requests", proj.id, {"status": proj.status, "progress": proj.progress_percent})
    db.commit()
    return {"success": True}


@router.post("/projects/{project_id}/decision")
def decide_project_request(
    project_id: str,
    payload: ProjectDecisionBody,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    decision = payload.decision.strip().upper()
    if decision not in ("APPROVED", "REJECTED"):
        raise HTTPException(status_code=400, detail="Decision must be APPROVED or REJECTED.")

    proj = (
        db.query(ProjectRequest)
        .options(joinedload(ProjectRequest.student))
        .filter(ProjectRequest.id == project_id)
        .first()
    )
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")

    proj.status = decision
    if payload.progress_percent is not None:
        proj.progress_percent = payload.progress_percent
    elif decision == "APPROVED" and proj.progress_percent < 20:
        proj.progress_percent = 20
    if payload.reason:
        proj.resource_notes = payload.reason.strip()

    db.add(
        Notification(
            title=f"Project {decision.title()}: {proj.title}",
            message=payload.reason.strip() if payload.reason else f"Your project request {proj.order_code} is now {decision}.",
            type="ANNOUNCEMENT",
            scope="PROJECT",
            project_id=proj.id,
            created_by_name=admin.full_name,
        )
    )
    email_log = send_project_status_email(
        db,
        to_email=proj.student.email,
        full_name=proj.student.full_name,
        user_code=proj.student.user_code,
        order_code=proj.order_code,
        project_title=proj.title,
        status=decision,
        progress_percent=proj.progress_percent,
        reason_or_note=payload.reason,
        github_repo_url=proj.github_repo_url,
        live_domain_url=proj.live_domain_url,
    )
    _record_audit(
        db,
        admin,
        f"PROJECT_{decision}",
        "project_requests",
        proj.id,
        {"order_code": proj.order_code, "reason": payload.reason or ""},
    )
    db.commit()
    return {"success": True, "status": proj.status, "email_status": email_log.status}


@router.delete("/projects/{project_id}")
def delete_project(
    project_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    proj = db.query(ProjectRequest).filter(ProjectRequest.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")
    _record_audit(db, admin, "DELETE_PROJECT", "project_requests", project_id, {"order_code": proj.order_code})
    db.delete(proj)
    db.commit()
    return {"success": True}


@router.post("/projects/{project_id}/milestones")
def create_milestone(
    project_id: str,
    payload: MilestoneCreateBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    count = db.query(ProjectMilestone).filter(ProjectMilestone.project_id == project_id).count()
    ms = ProjectMilestone(
        project_id=project_id,
        title=payload.title.strip(),
        description=payload.description.strip() or "Deliverable checkpoint",
        status=payload.status,
        due_date=payload.due_date.strip() if payload.due_date else None,
        notes=payload.notes.strip() if payload.notes else None,
        sort_order=count + 1,
        completed_at=datetime.now(timezone.utc) if payload.status == "COMPLETED" else None,
    )
    db.add(ms)
    db.commit()
    return {"success": True, "milestone_id": ms.id}


@router.patch("/milestones/{milestone_id}")
def update_milestone(
    milestone_id: str,
    payload: MilestoneUpdateBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ms = db.query(ProjectMilestone).filter(ProjectMilestone.id == milestone_id).first()
    if not ms:
        raise HTTPException(status_code=404, detail="Milestone not found.")

    if payload.title:
        ms.title = payload.title.strip()
    if payload.description is not None:
        ms.description = payload.description.strip()
    if payload.due_date is not None:
        ms.due_date = payload.due_date.strip() or None
    if payload.notes is not None:
        ms.notes = payload.notes.strip() or None
    if payload.status is not None:
        ms.status = payload.status
        ms.completed_at = (
            (ms.completed_at or datetime.now(timezone.utc))
            if payload.status == "COMPLETED"
            else None
        )
    db.commit()
    return {"success": True}


@router.delete("/milestones/{milestone_id}")
def delete_milestone(
    milestone_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ms = db.query(ProjectMilestone).filter(ProjectMilestone.id == milestone_id).first()
    if ms:
        db.delete(ms)
        db.commit()
    return {"success": True}


@router.patch("/students/{student_id}")
def update_student(
    student_id: str,
    payload: StudentPatchBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == student_id, User.role != "ADMIN").first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found.")

    if payload.full_name:
        user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        user.phone = payload.phone.strip() or None
    if payload.college is not None:
        user.college = payload.college.strip() or None
    if payload.degree_program is not None:
        user.degree_program = payload.degree_program.strip() or None
    if payload.semester is not None:
        user.semester = payload.semester.strip() or None
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    return {"success": True}


@router.post("/email-logs/{log_id}/retry")
def retry_failed_email(
    log_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    entry = db.query(EmailLog).filter(EmailLog.id == log_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Email log entry not found.")
    updated = retry_email_log(db, entry)
    _record_audit(db, admin, "RETRY_EMAIL", "email_logs", log_id, {"status": updated.status, "to": updated.to_email})
    db.commit()
    return {
        "success": updated.status == "SENT_SMTP",
        "status": updated.status,
        "error_message": updated.error_message,
    }


@router.delete("/students/{student_id}")
def delete_student_account(
    student_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == student_id, User.role != "ADMIN").first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found.")
    _record_audit(db, admin, "DELETE_STUDENT", "users", student_id, {"user_code": user.user_code, "email": user.email})
    db.delete(user)
    db.commit()
    return {"success": True}


@router.post("/students/{student_id}/resend-setup")
def admin_resend_setup_link(
    student_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == student_id, User.role != "ADMIN").first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found.")

    raw_token = create_password_setup_token(db, user.id)
    email_log = send_password_reset_email(
        db,
        to_email=user.email,
        full_name=user.full_name,
        user_code=user.user_code,
        setup_token=raw_token,
    )
    db.commit()
    return {
        "success": True,
        "email_log": {
            "to_email": email_log.to_email,
            "status": email_log.status,
            "setup_link": email_log.setup_link,
        },
    }


@router.post("/developers")
def create_developer(
    payload: DeveloperBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    dev = Developer(
        name=payload.name.strip(),
        role=payload.role.strip(),
        specialization=payload.specialization.strip(),
        email=payload.email.lower(),
        phone=payload.phone.strip(),
        experience_years=payload.experience_years,
        bio=payload.bio.strip(),
        github_url=payload.github_url,
        linkedin_url=payload.linkedin_url,
        is_active=payload.is_active,
    )
    db.add(dev)
    db.commit()
    return {"success": True, "developer_id": dev.id}


@router.patch("/developers/{dev_id}")
def update_developer(
    dev_id: str,
    payload: DeveloperPatchBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    dev = db.query(Developer).filter(Developer.id == dev_id).first()
    if not dev:
        raise HTTPException(status_code=404, detail="Developer not found.")
    for field in (
        "name", "role", "specialization", "email", "phone",
        "experience_years", "bio", "github_url", "linkedin_url", "is_active"
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(dev, field, val)
    db.commit()
    return {"success": True}


@router.delete("/developers/{dev_id}")
def delete_developer(
    dev_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    dev = db.query(Developer).filter(Developer.id == dev_id).first()
    if dev:
        db.delete(dev)
        db.commit()
    return {"success": True}


@router.post("/packages")
def create_package(
    payload: PackageBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    base_slug = _slugify(payload.name)
    slug = (
        f"{base_slug}-{int(datetime.now().timestamp()) % 10000}"
        if db.query(Package).filter(Package.slug == base_slug).first()
        else base_slug
    )
    count = db.query(Package).count()
    pkg = Package(
        slug=slug,
        name=payload.name.strip(),
        tagline=payload.tagline.strip(),
        description=payload.description.strip() or payload.tagline.strip(),
        price_inr=payload.price_inr,
        duration_days=payload.duration_days,
        max_team_size=payload.max_team_size,
        badge=payload.badge,
        is_popular=payload.is_popular,
        is_active=payload.is_active,
        sort_order=payload.sort_order or count + 1,
        features=payload.features,
        deliverables=payload.deliverables,
    )
    db.add(pkg)
    db.commit()
    return {"success": True, "package_id": pkg.id}


@router.patch("/packages/{pkg_id}")
def update_package(
    pkg_id: str,
    payload: PackagePatchBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    pkg = db.query(Package).filter(Package.id == pkg_id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found.")
    for field in (
        "name", "tagline", "description", "price_inr", "duration_days",
        "max_team_size", "badge", "is_popular", "is_active", "sort_order",
        "features", "deliverables"
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(pkg, field, val)
    db.commit()
    return {"success": True}


@router.delete("/packages/{pkg_id}")
def delete_package(
    pkg_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    pkg = db.query(Package).filter(Package.id == pkg_id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found.")
    if len(pkg.projects) > 0:
        raise HTTPException(
            status_code=400,
            detail="This package has existing student orders. Unpublish it instead of deleting.",
        )
    db.delete(pkg)
    db.commit()
    return {"success": True}


@router.post("/notifications")
def create_notification(
    payload: NotificationCreateBody,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if payload.scope == "PROJECT" and not payload.project_id:
        raise HTTPException(status_code=400, detail="Project ID required for PROJECT notifications.")
    if payload.scope == "USER" and not payload.user_id:
        raise HTTPException(status_code=400, detail="User ID required for USER notifications.")

    notif = Notification(
        title=payload.title.strip(),
        message=payload.message.strip(),
        type=payload.type,
        scope=payload.scope,
        project_id=payload.project_id if payload.scope == "PROJECT" else None,
        user_id=payload.user_id if payload.scope == "USER" else None,
        created_by_name=payload.created_by_name or admin.full_name,
    )
    db.add(notif)
    db.commit()
    return {"success": True, "notification_id": notif.id}


@router.delete("/notifications/{notif_id}")
def delete_notification(
    notif_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    n = db.query(Notification).filter(Notification.id == notif_id).first()
    if n:
        db.delete(n)
        db.commit()
    return {"success": True}


@router.post("/showcase")
def create_showcase_project(
    payload: ShowcaseBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    base_slug = _slugify(payload.title)
    slug = (
        f"{base_slug}-{int(datetime.now().timestamp()) % 10000}"
        if db.query(ShowcaseProject).filter(ShowcaseProject.slug == base_slug).first()
        else base_slug
    )
    count = db.query(ShowcaseProject).count()
    item = ShowcaseProject(
        slug=slug,
        title=payload.title.strip(),
        short_summary=payload.short_summary.strip(),
        full_description=payload.full_description.strip() or payload.short_summary.strip(),
        category=payload.category,
        academic_level=payload.academic_level,
        client_college=payload.client_college.strip(),
        batch_year=payload.batch_year.strip(),
        completion_days=payload.completion_days,
        metrics_highlight=payload.metrics_highlight.strip(),
        live_preview_url=payload.live_preview_url,
        repo_preview_note=payload.repo_preview_note,
        cover_theme=payload.cover_theme,
        is_featured=payload.is_featured,
        is_published=payload.is_published,
        tech_stack=payload.tech_stack,
        features=payload.features,
        deliverables=payload.deliverables,
        sort_order=count + 1,
    )
    db.add(item)
    db.commit()
    return {"success": True, "showcase_id": item.id}


@router.patch("/showcase/{item_id}")
def update_showcase_project(
    item_id: str,
    payload: ShowcasePatchBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    item = db.query(ShowcaseProject).filter(ShowcaseProject.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Showcase project not found.")
    for field in (
        "title", "short_summary", "full_description", "category", "academic_level",
        "client_college", "batch_year", "completion_days", "metrics_highlight",
        "live_preview_url", "repo_preview_note", "cover_theme", "is_featured",
        "is_published", "tech_stack", "features", "deliverables"
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(item, field, val)
    db.commit()
    return {"success": True}


@router.delete("/showcase/{item_id}")
def delete_showcase_project(
    item_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    item = db.query(ShowcaseProject).filter(ShowcaseProject.id == item_id).first()
    if item:
        db.delete(item)
        db.commit()
    return {"success": True}


@router.patch("/site-settings")
def update_site_settings(
    payload: SiteSettingPatchBody,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    settings = db.query(SiteSetting).filter(SiteSetting.id == "main").first()
    if not settings:
        raise HTTPException(status_code=404, detail="Site settings not initialized.")

    for field, val in payload.model_dump(exclude_unset=True).items():
        if val is not None:
            setattr(settings, field, val)

    _record_audit(db, admin, "UPDATE_SITE_SETTINGS", "site_settings", "main")
    db.commit()
    return {"settings": serialize_settings(settings)}


@router.post("/faqs")
def create_faq(
    payload: FAQBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    faq = FAQ(
        question=payload.question.strip(),
        answer=payload.answer.strip(),
        sort_order=payload.sort_order,
        is_published=payload.is_published,
    )
    db.add(faq)
    db.commit()
    return {"success": True, "faq_id": faq.id}


@router.delete("/faqs/{faq_id}")
def delete_faq(
    faq_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    f = db.query(FAQ).filter(FAQ.id == faq_id).first()
    if f:
        db.delete(f)
        db.commit()
    return {"success": True}


@router.patch("/inquiries/{inquiry_id}")
def update_inquiry_status(
    inquiry_id: str,
    payload: InquiryStatusBody,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    inq = db.query(ContactInquiry).filter(ContactInquiry.id == inquiry_id).first()
    if not inq:
        raise HTTPException(status_code=404, detail="Inquiry not found.")
    inq.status = payload.status
    db.commit()
    return {"success": True}
