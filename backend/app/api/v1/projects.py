import random
import re
from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.models import (
    Invoice,
    Notification,
    Package,
    Payment,
    ProjectDocument,
    ProjectMilestone,
    ProjectRequest,
    TeamMember,
    User,
)
from app.db.session import get_db
from app.schemas.schemas import ProjectSubmitRequest
from app.services.auth_service import (
    create_password_setup_token,
    generate_unique_invoice_number,
    generate_unique_order_code,
    generate_unique_user_code,
)
from app.services.email_service import (
    send_admin_new_project_email,
    send_student_onboarding_email,
    send_team_member_invite_email,
)
from app.services.invoice_service import generate_invoice_pdf_bytes
from app.services.storage_service import (
    delete_stored_file,
    read_stored_file,
    store_project_file,
)

router = APIRouter(prefix="/projects", tags=["Projects, Invoices & Documents"])

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _can_access_project(db: Session, project: ProjectRequest, user: User) -> bool:
    if user.role == "ADMIN" or project.student_id == user.id:
        return True
    tm = (
        db.query(TeamMember)
        .filter(
            TeamMember.project_id == project.id,
            (TeamMember.user_id == user.id) | (TeamMember.email == user.email),
        )
        .first()
    )
    return tm is not None


FREE_BYPASS_COUPON = "FREE100%"


@router.post("/submit")
def submit_project_request(payload: ProjectSubmitRequest, db: Session = Depends(get_db)):
    normalized_coupon = (payload.coupon_code or "").strip().upper()
    is_coupon_bypass = normalized_coupon == FREE_BYPASS_COUPON
    if normalized_coupon and not is_coupon_bypass:
        raise HTTPException(
            status_code=400,
            detail="Invalid coupon code. Enter FREE100% to bypass package selection and payment.",
        )

    pkg: Optional[Package] = None
    if payload.package_id:
        pkg = db.query(Package).filter(Package.id == payload.package_id).first()
        if not pkg or not pkg.is_active:
            raise HTTPException(status_code=400, detail="Selected package is invalid or unavailable.")
    elif is_coupon_bypass:
        pkg = (
            db.query(Package)
            .filter(Package.is_active.is_(True))
            .order_by(Package.is_popular.desc(), Package.sort_order.asc())
            .first()
        )
        if not pkg:
            raise HTTPException(status_code=400, detail="No active service configuration available.")
    else:
        raise HTTPException(
            status_code=400,
            detail="Please select a package or apply coupon code FREE100%.",
        )

    lead_email = payload.email.lower().strip()
    seen_emails = {lead_email}
    clean_team = []

    for tm in payload.team_members:
        m_name = tm.full_name.strip()
        m_email = tm.email.strip().lower()
        if not m_name and not m_email:
            continue
        if not m_name or not EMAIL_REGEX.match(m_email):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid name or email for team member '{m_name or m_email}'.",
            )
        if m_email in seen_emails:
            continue
        seen_emails.add(m_email)
        clean_team.append(
            {
                "full_name": m_name,
                "email": m_email,
                "phone": tm.phone.strip() if tm.phone else None,
                "role_in_team": (tm.role_in_team or "Co-Developer").strip(),
                "roll_number": tm.roll_number.strip() if tm.roll_number else None,
            }
        )

    effective_max_team = max(pkg.max_team_size, 4) if is_coupon_bypass else pkg.max_team_size
    if len(clean_team) + 1 > effective_max_team:
        raise HTTPException(
            status_code=400,
            detail=f"Package '{pkg.name}' supports up to {effective_max_team} total team members (including lead).",
        )

    lead_user = db.query(User).filter(User.email == lead_email).first()
    if lead_user and lead_user.role == "ADMIN":
        raise HTTPException(
            status_code=400,
            detail="Administrator email cannot be used for student submissions.",
        )

    if not lead_user:
        lead_user = User(
            user_code=generate_unique_user_code(db, "SFT"),
            email=lead_email,
            role="STUDENT",
            full_name=payload.full_name.strip(),
            phone=payload.phone.strip(),
            college=payload.college.strip(),
            degree_program=payload.degree_program.strip(),
            semester=payload.semester.strip() if payload.semester else None,
            is_active=True,
        )
        db.add(lead_user)
        db.flush()
    else:
        lead_user.full_name = payload.full_name.strip()
        lead_user.phone = payload.phone.strip()
        lead_user.college = payload.college.strip()
        lead_user.degree_program = payload.degree_program.strip()
        if payload.semester:
            lead_user.semester = payload.semester.strip()

    order_code = generate_unique_order_code(db)
    if is_coupon_bypass:
        total_price = 0.0
        amount_paid = 0.0
        balance_due = 0.0
        payment_status = "PAID"
        effective_payment_method = f"COUPON_BYPASS ({FREE_BYPASS_COUPON})"
        invoice_notes = (
            f"100% Coupon Bypass Applied ({FREE_BYPASS_COUPON}) — Package Selection Skipped"
            if not payload.package_id
            else f"100% Coupon Bypass Applied ({FREE_BYPASS_COUPON}) — {pkg.name}"
        )
        tx_ref = f"CPN-FREE100-{random.randint(100000, 999999)}"
    else:
        total_price = float(pkg.price_inr)
        is_deposit = payload.payment_plan == "DEPOSIT_50"
        amount_paid = round(total_price * 0.5, 2) if is_deposit else total_price
        balance_due = round(total_price - amount_paid, 2)
        payment_status = "PARTIAL" if is_deposit else "PAID"
        effective_payment_method = payload.payment_method
        invoice_notes = f"Package purchase: {pkg.name} ({payload.payment_plan})"
        tx_ref = f"TXN-SFT-{random.randint(100000, 999999)}"

    project = ProjectRequest(
        order_code=order_code,
        student_id=lead_user.id,
        package_id=pkg.id,
        title=payload.title.strip(),
        category=payload.category.strip(),
        academic_level=payload.academic_level.strip(),
        tech_stack=payload.tech_stack.strip(),
        description=payload.description.strip(),
        features_requested=(
            payload.features_requested.strip()
            or "Full-stack implementation, authentication, database integration, and documentation."
        ),
        target_deadline=payload.target_deadline.strip() if payload.target_deadline else None,
        preferred_domain=payload.preferred_domain.strip() if payload.preferred_domain else None,
        status="SUBMITTED",
        progress_percent=10,
        payment_status=payment_status,
        github_branch="main",
        resource_notes="Engineering request received. Developer assignment and repository provisioning are underway.",
    )
    db.add(project)
    db.flush()

    invoice_number = generate_unique_invoice_number(db)
    invoice = Invoice(
        invoice_number=invoice_number,
        project_id=project.id,
        student_id=lead_user.id,
        subtotal_inr=total_price,
        gst_inr=0.0,
        total_inr=total_price,
        amount_paid_inr=amount_paid,
        balance_due_inr=balance_due,
        status=payment_status,
        notes=invoice_notes,
    )
    db.add(invoice)
    db.flush()

    payment = Payment(
        invoice_id=invoice.id,
        project_id=project.id,
        transaction_ref=tx_ref,
        payment_method=effective_payment_method,
        amount_inr=amount_paid,
        status="SUCCESS",
    )
    db.add(payment)

    milestones = [
        ProjectMilestone(
            project_id=project.id,
            title="Requirement Discovery & System Architecture",
            description="Review abstract, finalize PostgreSQL schema, and confirm feature scope.",
            status="IN_PROGRESS",
            sort_order=1,
            notes="Submitted via online portal.",
        ),
        ProjectMilestone(
            project_id=project.id,
            title="GitHub Repository & Core Backend Setup",
            description="Initialize repository, JWT auth, FastAPI endpoints, and models.",
            status="PENDING",
            sort_order=2,
        ),
        ProjectMilestone(
            project_id=project.id,
            title="Frontend UI & Feature Implementation",
            description="Build responsive screens, dashboards, and core user workflows.",
            status="PENDING",
            sort_order=3,
        ),
        ProjectMilestone(
            project_id=project.id,
            title="Staging Domain Deployment & QA Testing",
            description="Deploy preview build, test edge cases, and share live domain.",
            status="PENDING",
            sort_order=4,
        ),
        ProjectMilestone(
            project_id=project.id,
            title="Documentation, Report & Final Viva Handover",
            description="Deliver code walkthrough, blackbook/report, and viva coaching.",
            status="PENDING",
            sort_order=5,
        ),
    ]
    db.add_all(milestones)

    lead_setup_token = create_password_setup_token(db, lead_user.id)
    lead_email_log = send_student_onboarding_email(
        db,
        to_email=lead_user.email,
        full_name=lead_user.full_name,
        user_code=lead_user.user_code,
        setup_token=lead_setup_token,
        project_title=project.title,
        package_name=pkg.name,
        order_code=project.order_code,
        invoice_number=invoice.invoice_number,
        amount_paid=amount_paid,
    )
    send_admin_new_project_email(
        db,
        student_name=lead_user.full_name,
        student_email=lead_user.email,
        user_code=lead_user.user_code,
        order_code=project.order_code,
        project_title=project.title,
        package_name=pkg.name,
        amount_paid=amount_paid,
        payment_method=effective_payment_method,
    )

    team_email_previews = []
    for tm in clean_team:
        member_user = db.query(User).filter(User.email == tm["email"]).first()
        needs_setup = False
        if not member_user:
            member_user = User(
                user_code=generate_unique_user_code(db, "SFT"),
                email=tm["email"],
                role="TEAM_MEMBER",
                full_name=tm["full_name"],
                phone=tm["phone"],
                college=lead_user.college,
                degree_program=lead_user.degree_program,
                semester=lead_user.semester,
                is_active=True,
            )
            db.add(member_user)
            db.flush()
            needs_setup = True
        elif not member_user.password_hash:
            needs_setup = True

        db.add(
            TeamMember(
                project_id=project.id,
                user_id=member_user.id,
                full_name=tm["full_name"],
                email=tm["email"],
                phone=tm["phone"],
                role_in_team=tm["role_in_team"],
                roll_number=tm["roll_number"],
                added_by_user_id=lead_user.id,
            )
        )

        if needs_setup and member_user.role != "ADMIN":
            member_token = create_password_setup_token(db, member_user.id)
            member_log = send_team_member_invite_email(
                db,
                to_email=member_user.email,
                full_name=member_user.full_name,
                user_code=member_user.user_code,
                setup_token=member_token,
                project_title=project.title,
                lead_name=lead_user.full_name,
                role_in_team=tm["role_in_team"],
            )
            team_email_previews.append(
                {
                    "full_name": member_user.full_name,
                    "email": member_user.email,
                    "user_code": member_user.user_code,
                    "setup_link": member_log.setup_link if member_log.status != "SENT_SMTP" else None,
                    "status": member_log.status,
                }
            )

    db.add(
        Notification(
            title=f"Project Request Confirmed ({project.order_code})",
            message=(
                f"Welcome {lead_user.full_name}! Your request for '{project.title}' under "
                f"{pkg.name} (Invoice {invoice.invoice_number}) is queued for architecture review."
            ),
            type="UPDATE",
            scope="PROJECT",
            project_id=project.id,
            created_by_name="StudentForge Onboarding",
        )
    )

    db.commit()

    return {
        "success": True,
        "order_code": project.order_code,
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "payment_ref": payment.transaction_ref,
        "amount_paid": amount_paid,
        "user_code": lead_user.user_code,
        "project_title": project.title,
        "package_name": pkg.name,
        "email_delivery": {
            "to_email": lead_email_log.to_email,
            "status": lead_email_log.status,
            "setup_link": lead_email_log.setup_link if lead_email_log.status != "SENT_SMTP" else None,
        },
        "team_emails": team_email_previews,
    }


@router.post("/{project_id}/documents")
async def upload_project_document(
    project_id: str,
    title: str = Form(...),
    doc_type: str = Form("OTHER"),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = db.query(ProjectRequest).filter(ProjectRequest.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    if not _can_access_project(db, project, current_user):
        raise HTTPException(status_code=403, detail="Access denied for this project.")

    clean_name, mime_type, storage_path, size_bytes, backend = await store_project_file(
        project.id, file
    )

    doc = ProjectDocument(
        project_id=project.id,
        uploaded_by_user_id=current_user.id,
        title=title.strip() or clean_name,
        doc_type=doc_type.strip().upper(),
        file_name=clean_name,
        mime_type=mime_type,
        file_size_bytes=size_bytes,
        storage_backend=backend,
        storage_path=storage_path,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return {
        "document": {
            "id": doc.id,
            "project_id": doc.project_id,
            "title": doc.title,
            "doc_type": doc.doc_type,
            "file_name": doc.file_name,
            "mime_type": doc.mime_type,
            "file_size_bytes": doc.file_size_bytes,
            "storage_backend": doc.storage_backend,
            "created_at": doc.created_at.isoformat(),
        }
    }


@router.get("/documents/{doc_id}/download")
async def download_project_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(ProjectDocument).filter(ProjectDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    project = db.query(ProjectRequest).filter(ProjectRequest.id == doc.project_id).first()
    if not project or not _can_access_project(db, project, current_user):
        raise HTTPException(status_code=403, detail="Access denied.")

    content = await read_stored_file(doc.storage_backend, doc.storage_path)
    return Response(
        content=content,
        media_type=doc.mime_type,
        headers={
            "Content-Disposition": f'attachment; filename="{doc.file_name}"',
        },
    )


@router.delete("/documents/{doc_id}")
def delete_project_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(ProjectDocument).filter(ProjectDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    project = db.query(ProjectRequest).filter(ProjectRequest.id == doc.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if current_user.role != "ADMIN" and project.student_id != current_user.id and doc.uploaded_by_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only admins or uploaders can remove documents.")

    delete_stored_file(doc.storage_backend, doc.storage_path)
    db.delete(doc)
    db.commit()
    return {"success": True}


@router.get("/invoices/{invoice_id}/pdf")
def download_invoice_pdf(
    invoice_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")

    project = db.query(ProjectRequest).filter(ProjectRequest.id == invoice.project_id).first()
    if not project or not _can_access_project(db, project, current_user):
        raise HTTPException(status_code=403, detail="Access denied.")

    pdf_bytes = generate_invoice_pdf_bytes(invoice, project, project.student)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{invoice.invoice_number}.pdf"',
        },
    )
