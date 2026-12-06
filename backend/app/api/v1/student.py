from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.db.models import (
    Notification,
    NotificationRead,
    ProjectRequest,
    TeamMember,
    User,
)
from app.db.session import get_db
from app.schemas.schemas import (
    AddTeamMemberBody,
    ChangePasswordBody,
    MarkNotificationsReadBody,
    StudentProfileUpdateBody,
    UpdateTeamMemberBody,
)
from app.services.auth_service import (
    create_password_setup_token,
    generate_unique_user_code,
)
from app.services.email_service import send_team_member_invite_email

router = APIRouter(prefix="/student", tags=["Student & Team Dashboard"])


def serialize_project_for_dashboard(proj: ProjectRequest) -> dict:
    return {
        "id": proj.id,
        "order_code": proj.order_code,
        "student_id": proj.student_id,
        "title": proj.title,
        "category": proj.category,
        "academic_level": proj.academic_level,
        "tech_stack": proj.tech_stack,
        "description": proj.description,
        "features_requested": proj.features_requested,
        "target_deadline": proj.target_deadline,
        "preferred_domain": proj.preferred_domain,
        "status": proj.status,
        "progress_percent": proj.progress_percent,
        "payment_status": proj.payment_status,
        "github_repo_url": proj.github_repo_url,
        "github_branch": proj.github_branch,
        "live_domain_url": proj.live_domain_url,
        "hosting_provider": proj.hosting_provider,
        "domain_expiry_info": proj.domain_expiry_info,
        "docs_url": proj.docs_url,
        "demo_video_url": proj.demo_video_url,
        "resource_notes": proj.resource_notes,
        "created_at": proj.created_at.isoformat(),
        "student": {
            "id": proj.student.id,
            "user_code": proj.student.user_code,
            "full_name": proj.student.full_name,
            "email": proj.student.email,
            "phone": proj.student.phone,
            "college": proj.student.college,
            "degree_program": proj.student.degree_program,
            "semester": proj.student.semester,
        },
        "package": {
            "id": proj.package.id,
            "name": proj.package.name,
            "price_inr": float(proj.package.price_inr),
            "duration_days": proj.package.duration_days,
            "max_team_size": proj.package.max_team_size,
            "deliverables": proj.package.deliverables or [],
        },
        "developer": (
            {
                "id": proj.developer.id,
                "name": proj.developer.name,
                "role": proj.developer.role,
                "specialization": proj.developer.specialization,
                "email": proj.developer.email,
                "phone": proj.developer.phone,
                "experience_years": proj.developer.experience_years,
                "bio": proj.developer.bio,
                "github_url": proj.developer.github_url,
                "linkedin_url": proj.developer.linkedin_url,
            }
            if proj.developer
            else None
        ),
        "milestones": [
            {
                "id": m.id,
                "title": m.title,
                "description": m.description,
                "status": m.status,
                "due_date": m.due_date,
                "completed_at": m.completed_at.isoformat() if m.completed_at else None,
                "notes": m.notes,
            }
            for m in proj.milestones
        ],
        "team_members": [
            {
                "id": tm.id,
                "full_name": tm.full_name,
                "email": tm.email,
                "phone": tm.phone,
                "role_in_team": tm.role_in_team,
                "roll_number": tm.roll_number,
                "user": (
                    {
                        "id": tm.user.id,
                        "user_code": tm.user.user_code,
                        "password_set_at": (
                            tm.user.password_set_at.isoformat()
                            if tm.user.password_set_at
                            else None
                        ),
                        "is_active": tm.user.is_active,
                    }
                    if tm.user
                    else None
                ),
            }
            for tm in proj.team_members
        ],
        "invoices": [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "total_inr": float(inv.total_inr),
                "amount_paid_inr": float(inv.amount_paid_inr),
                "balance_due_inr": float(inv.balance_due_inr),
                "status": inv.status,
                "issued_at": inv.issued_at.isoformat(),
            }
            for inv in proj.invoices
        ],
        "documents": [
            {
                "id": d.id,
                "title": d.title,
                "doc_type": d.doc_type,
                "file_name": d.file_name,
                "mime_type": d.mime_type,
                "file_size_bytes": d.file_size_bytes,
                "created_at": d.created_at.isoformat(),
            }
            for d in proj.documents
        ],
    }


@router.get("/dashboard")
def get_student_dashboard(
    current_user: User = Depends(get_current_user),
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
        .filter(
            or_(
                ProjectRequest.student_id == current_user.id,
                ProjectRequest.team_members.any(
                    or_(
                        TeamMember.user_id == current_user.id,
                        TeamMember.email == current_user.email,
                    )
                ),
            )
        )
        .order_by(ProjectRequest.created_at.desc())
        .all()
    )

    project_ids = [p.id for p in projects]

    notif_conditions = [
        Notification.scope == "GLOBAL",
        (Notification.scope == "USER") & (Notification.user_id == current_user.id),
    ]
    if project_ids:
        notif_conditions.append(
            (Notification.scope == "PROJECT") & (Notification.project_id.in_(project_ids))
        )

    notifications = (
        db.query(Notification)
        .options(
            joinedload(Notification.project),
            joinedload(Notification.reads),
        )
        .filter(or_(*notif_conditions))
        .order_by(Notification.created_at.desc())
        .all()
    )

    read_ids = {
        r.notification_id
        for n in notifications
        for r in n.reads
        if r.user_id == current_user.id
    }

    return {
        "user": {
            "id": current_user.id,
            "user_code": current_user.user_code,
            "email": current_user.email,
            "role": current_user.role,
            "full_name": current_user.full_name,
            "phone": current_user.phone,
            "college": current_user.college,
            "degree_program": current_user.degree_program,
            "semester": current_user.semester,
        },
        "projects": [serialize_project_for_dashboard(p) for p in projects],
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "scope": n.scope,
                "project_id": n.project_id,
                "project_title": n.project.title if n.project else None,
                "order_code": n.project.order_code if n.project else None,
                "created_by_name": n.created_by_name,
                "created_at": n.created_at.isoformat(),
                "is_read": n.id in read_ids,
            }
            for n in notifications
        ],
    }


@router.post("/team")
def add_team_member(
    payload: AddTeamMemberBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = (
        db.query(ProjectRequest)
        .options(
            joinedload(ProjectRequest.package),
            joinedload(ProjectRequest.team_members),
            joinedload(ProjectRequest.student),
        )
        .filter(ProjectRequest.id == payload.project_id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if project.student_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(
            status_code=403,
            detail="Only the project lead or an administrator can add team members.",
        )

    m_email = payload.email.lower().strip()
    if m_email == project.student.email.lower():
        raise HTTPException(status_code=400, detail="Project lead is already part of this team.")

    if any(m.email.lower() == m_email for m in project.team_members):
        raise HTTPException(status_code=400, detail="This email is already added to the project team.")

    if len(project.team_members) + 1 >= project.package.max_team_size:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum team limit ({project.package.max_team_size} members including lead) reached.",
        )

    member_user = db.query(User).filter(User.email == m_email).first()
    if member_user and member_user.role == "ADMIN":
        raise HTTPException(status_code=400, detail="Administrator email cannot be added as a student member.")

    if not member_user:
        member_user = User(
            user_code=generate_unique_user_code(db, "SFT"),
            email=m_email,
            role="TEAM_MEMBER",
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip() if payload.phone else None,
            college=project.student.college,
            degree_program=project.student.degree_program,
            semester=project.student.semester,
            is_active=True,
        )
        db.add(member_user)
        db.flush()

    member = TeamMember(
        project_id=project.id,
        user_id=member_user.id,
        full_name=payload.full_name.strip(),
        email=m_email,
        phone=payload.phone.strip() if payload.phone else None,
        role_in_team=payload.role_in_team.strip(),
        roll_number=payload.roll_number.strip() if payload.roll_number else None,
        added_by_user_id=current_user.id,
    )
    db.add(member)

    setup_preview = None
    if not member_user.password_hash:
        raw_token = create_password_setup_token(db, member_user.id)
        email_log = send_team_member_invite_email(
            db,
            to_email=member_user.email,
            full_name=member_user.full_name,
            user_code=member_user.user_code,
            setup_token=raw_token,
            project_title=project.title,
            lead_name=project.student.full_name,
            role_in_team=member.role_in_team,
        )
        setup_preview = {
            "user_code": member_user.user_code,
            "setup_link": email_log.setup_link if email_log.status != "SENT_SMTP" else None,
            "status": email_log.status,
        }

    db.add(
        Notification(
            title=f"New Team Member Joined: {member.full_name}",
            message=f"{member.full_name} ({member.role_in_team}) joined '{project.title}' with shared dashboard access.",
            type="UPDATE",
            scope="PROJECT",
            project_id=project.id,
            created_by_name=current_user.full_name,
        )
    )
    db.commit()
    db.refresh(member)

    return {
        "success": True,
        "member": {
            "id": member.id,
            "full_name": member.full_name,
            "email": member.email,
            "role_in_team": member.role_in_team,
            "user_code": member_user.user_code,
        },
        "setup_preview": setup_preview,
    }


@router.patch("/team/{member_id}")
def update_team_member(
    member_id: str,
    payload: UpdateTeamMemberBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member = db.query(TeamMember).filter(TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")

    if member.project.student_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Forbidden.")

    if payload.full_name:
        member.full_name = payload.full_name.strip()
    if payload.phone is not None:
        member.phone = payload.phone.strip() or None
    if payload.role_in_team:
        member.role_in_team = payload.role_in_team.strip()
    if payload.roll_number is not None:
        member.roll_number = payload.roll_number.strip() or None

    db.commit()
    return {"success": True}


@router.patch("/profile")
def update_student_profile(
    payload: StudentProfileUpdateBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    if payload.college is not None:
        current_user.college = payload.college.strip() or None
    if payload.degree_program is not None:
        current_user.degree_program = payload.degree_program.strip() or None
    if payload.semester is not None:
        current_user.semester = payload.semester.strip() or None
    db.commit()
    db.refresh(current_user)
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "user_code": current_user.user_code,
            "email": current_user.email,
            "role": current_user.role,
            "full_name": current_user.full_name,
            "phone": current_user.phone,
            "college": current_user.college,
            "degree_program": current_user.degree_program,
            "semester": current_user.semester,
        },
    }


@router.post("/change-password")
def change_student_password(
    payload: ChangePasswordBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.password_hash or not verify_password(
        payload.current_password, current_user.password_hash
    ):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version += 1
    db.commit()
    fresh_token = create_access_token(
        current_user.id,
        current_user.role,
        current_user.user_code,
        current_user.email,
        token_version=current_user.token_version,
    )
    return {"success": True, "access_token": fresh_token}


@router.delete("/team/{member_id}")
def remove_team_member(
    member_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member = db.query(TeamMember).filter(TeamMember.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found.")

    if member.project.student_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Forbidden.")

    db.delete(member)
    db.commit()
    return {"success": True}


@router.patch("/profile")
def update_student_profile(
    payload: StudentProfileUpdateBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    if payload.college is not None:
        current_user.college = payload.college.strip() or None
    if payload.degree_program is not None:
        current_user.degree_program = payload.degree_program.strip() or None
    if payload.semester is not None:
        current_user.semester = payload.semester.strip() or None
    db.commit()
    db.refresh(current_user)
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "user_code": current_user.user_code,
            "email": current_user.email,
            "role": current_user.role,
            "full_name": current_user.full_name,
            "phone": current_user.phone,
            "college": current_user.college,
            "degree_program": current_user.degree_program,
            "semester": current_user.semester,
        },
    }


@router.post("/change-password")
def change_student_password(
    payload: ChangePasswordBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.password_hash or not verify_password(
        payload.current_password, current_user.password_hash
    ):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version += 1
    db.commit()
    fresh_token = create_access_token(
        current_user.id,
        current_user.role,
        current_user.user_code,
        current_user.email,
        token_version=current_user.token_version,
    )
    return {"success": True, "access_token": fresh_token}


@router.post("/notifications/read")
def mark_notifications_read(
    payload: MarkNotificationsReadBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    for notif_id in payload.notification_ids:
        exists = (
            db.query(NotificationRead)
            .filter(
                NotificationRead.notification_id == notif_id,
                NotificationRead.user_id == current_user.id,
            )
            .first()
        )
        if not exists:
            db.add(
                NotificationRead(
                    notification_id=notif_id,
                    user_id=current_user.id,
                )
            )
    db.commit()
    return {"success": True}


@router.patch("/profile")
def update_student_profile(
    payload: StudentProfileUpdateBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    if payload.college is not None:
        current_user.college = payload.college.strip() or None
    if payload.degree_program is not None:
        current_user.degree_program = payload.degree_program.strip() or None
    if payload.semester is not None:
        current_user.semester = payload.semester.strip() or None
    db.commit()
    db.refresh(current_user)
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "user_code": current_user.user_code,
            "email": current_user.email,
            "role": current_user.role,
            "full_name": current_user.full_name,
            "phone": current_user.phone,
            "college": current_user.college,
            "degree_program": current_user.degree_program,
            "semester": current_user.semester,
        },
    }


@router.post("/change-password")
def change_student_password(
    payload: ChangePasswordBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.password_hash or not verify_password(
        payload.current_password, current_user.password_hash
    ):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    current_user.password_hash = hash_password(payload.new_password)
    current_user.token_version += 1
    db.commit()
    fresh_token = create_access_token(
        current_user.id,
        current_user.role,
        current_user.user_code,
        current_user.email,
        token_version=current_user.token_version,
    )
    return {"success": True, "access_token": fresh_token}
