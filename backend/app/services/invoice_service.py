from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from app.db.models import Invoice, ProjectRequest, User


def generate_invoice_pdf_bytes(
    invoice: Invoice,
    project: ProjectRequest,
    student: User,
) -> bytes:
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    # Header navy-purple banner
    pdf.setFillColor(colors.HexColor("#170F42"))
    pdf.rect(0, height - 42 * mm, width, 42 * mm, stroke=0, fill=1)

    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(20 * mm, height - 19 * mm, "StudentForge Technology")
    pdf.setFont("Helvetica", 10)
    pdf.setFillColor(colors.HexColor("#C4B5FD"))
    pdf.drawString(20 * mm, height - 26 * mm, "Academic & Technical Project Engineering Studio")
    pdf.drawString(20 * mm, height - 32 * mm, "Email: kartikborade2006@gmail.com | Web: studentforgetech.com")

    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 16)
    pdf.drawRightString(width - 20 * mm, height - 20 * mm, "TAX INVOICE / RECEIPT")
    pdf.setFont("Helvetica", 10)
    pdf.drawRightString(width - 20 * mm, height - 27 * mm, f"Invoice #: {invoice.invoice_number}")
    pdf.drawRightString(width - 20 * mm, height - 33 * mm, f"Order Ref: {project.order_code}")

    # Billed To & Meta
    y = height - 58 * mm
    pdf.setFillColor(colors.HexColor("#0F172A"))
    pdf.setFont("Helvetica-Bold", 11)
    pdf.drawString(20 * mm, y, "Billed To:")
    pdf.setFont("Helvetica", 10)
    pdf.drawString(20 * mm, y - 6 * mm, f"{student.full_name} ({student.user_code})")
    pdf.drawString(20 * mm, y - 12 * mm, f"Email: {student.email}")
    if student.college:
        pdf.drawString(20 * mm, y - 18 * mm, f"Institution: {student.college}")

    issued_str = invoice.issued_at.strftime("%d %b %Y") if invoice.issued_at else "—"
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawRightString(width - 20 * mm, y, f"Issued Date: {issued_str}")
    pdf.drawRightString(width - 20 * mm, y - 6 * mm, f"Payment Status: {invoice.status}")
    pdf.drawRightString(width - 20 * mm, y - 12 * mm, f"Academic Level: {project.academic_level}")

    # Line items table header
    y -= 34 * mm
    pdf.setFillColor(colors.HexColor("#F1F5F9"))
    pdf.rect(20 * mm, y - 3 * mm, width - 40 * mm, 10 * mm, stroke=0, fill=1)
    pdf.setFillColor(colors.HexColor("#334155"))
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(24 * mm, y, "Package & Project Description")
    pdf.drawRightString(width - 24 * mm, y, "Amount (INR)")

    y -= 12 * mm
    pdf.setFillColor(colors.HexColor("#0F172A"))
    pdf.setFont("Helvetica-Bold", 10)
    pkg_name = project.package.name if project.package else "Engineering Package"
    pdf.drawString(24 * mm, y, f"{pkg_name} — {project.title[:58]}")
    pdf.setFont("Helvetica", 10)
    pdf.drawRightString(width - 24 * mm, y, f"INR {float(invoice.subtotal_inr):,.2f}")

    y -= 7 * mm
    pdf.setFillColor(colors.HexColor("#64748B"))
    pdf.setFont("Helvetica", 9)
    pdf.drawString(24 * mm, y, f"Category: {project.category} | Stack: {project.tech_stack[:62]}")

    # Divider
    y -= 12 * mm
    pdf.setStrokeColor(colors.HexColor("#CBD5E1"))
    pdf.line(20 * mm, y, width - 20 * mm, y)

    # Totals
    y -= 10 * mm
    pdf.setFillColor(colors.HexColor("#334155"))
    pdf.setFont("Helvetica", 10)
    pdf.drawRightString(width - 65 * mm, y, "Subtotal:")
    pdf.drawRightString(width - 24 * mm, y, f"INR {float(invoice.subtotal_inr):,.2f}")

    y -= 6 * mm
    pdf.drawRightString(width - 65 * mm, y, "Tax / GST:")
    pdf.drawRightString(width - 24 * mm, y, f"INR {float(invoice.gst_inr):,.2f}")

    y -= 7 * mm
    pdf.setFont("Helvetica-Bold", 11)
    pdf.setFillColor(colors.HexColor("#5E24E4"))
    pdf.drawRightString(width - 65 * mm, y, "Total Payable:")
    pdf.drawRightString(width - 24 * mm, y, f"INR {float(invoice.total_inr):,.2f}")

    y -= 7 * mm
    pdf.setFont("Helvetica-Bold", 10)
    pdf.setFillColor(colors.HexColor("#059669"))
    pdf.drawRightString(width - 65 * mm, y, "Amount Paid:")
    pdf.drawRightString(width - 24 * mm, y, f"INR {float(invoice.amount_paid_inr):,.2f}")

    y -= 6 * mm
    pdf.setFillColor(colors.HexColor("#DC2626") if float(invoice.balance_due_inr) > 0 else colors.HexColor("#475569"))
    pdf.setFont("Helvetica", 10)
    pdf.drawRightString(width - 65 * mm, y, "Balance Due:")
    pdf.drawRightString(width - 24 * mm, y, f"INR {float(invoice.balance_due_inr):,.2f}")

    # Footer
    pdf.setFillColor(colors.HexColor("#64748B"))
    pdf.setFont("Helvetica", 8.5)
    pdf.drawString(20 * mm, 24 * mm, "Thank you for engineering with StudentForge Technology.")
    pdf.drawString(20 * mm, 19 * mm, "This is a system-generated invoice accessible anytime inside your Student Dashboard.")

    pdf.showPage()
    pdf.save()
    return buffer.getvalue()
