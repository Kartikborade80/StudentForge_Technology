from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.db.models import (
    FAQ,
    Package,
    SiteSetting,
    User,
)

settings = get_settings()


def init_and_seed(db: Session) -> None:
    """
    Production-safe idempotent initializer.
    Seeds core site settings, service packages, FAQs, and the primary administrator account
    without creating dummy student accounts, fake transactions, or fictional project data.
    """
    # 1. Site Settings & Founder Profile
    site = db.query(SiteSetting).filter(SiteSetting.id == "main").first()
    if not site:
        db.add(
            SiteSetting(
                id="main",
                company_name="StudentForge Technology",
                tagline="Precision Engineering for Academic & Technical Innovation",
                hero_title="Full-stack engineering for academic projects",
                hero_subtitle=(
                    "StudentForge Technology partners with diploma and degree students across "
                    "Computer Science, IT, AI/ML, IoT, and Cloud to build production-grade academic "
                    "projects with real GitHub repos, live domains, and guided viva mentorship."
                ),
                hero_cta_label="Start Your Project",
                about_headline="Bridging Academic Foundations with Real-World Software Engineering",
                about_mission=(
                    "To empower every diploma and engineering student with industry-grade project "
                    "architecture, clean documented source code, real cloud deployments, and hands-on "
                    "technical mentorship—eliminating generic copy-paste templates."
                ),
                about_vision=(
                    "To become the premier student engineering studio where academic ideas evolve "
                    "into deployable, portfolio-ready software and intelligent hardware systems."
                ),
                about_story=(
                    "StudentForge Technology was established so diploma and degree students can build "
                    "authentic, verifiable engineering systems instead of relying on broken templates. "
                    "Our engineering mentors guide student teams from requirements specification and "
                    "GitHub versioning through live domain deployment and confident viva defense."
                ),
                founder_name="Kartik Borade",
                founder_title="Founder, StudentForge Technology",
                founder_bio=(
                    "Full-stack systems architect and technical mentor specializing in Python/FastAPI "
                    "backends, Next.js cloud platforms, PostgreSQL/Supabase data systems, and applied AI. "
                    "Dedicated to mentoring diploma and engineering teams to ship real, industry-ready projects."
                ),
                founder_education="Engineering & Full-Stack Architecture • Python & Cloud Systems",
                founder_experience="Full-Stack Systems Architecture • Academic & Technical Project Mentorship",
                founder_quote=(
                    "Your academic project should not end at the viva table—it should be the "
                    "strongest engineering system on your GitHub profile and resume."
                ),
                founder_email="kartikborade2006@gmail.com",
                founder_phone="+91 8010374800",
                founder_linkedin="https://www.linkedin.com/in/kartikborade/",
                founder_github="https://github.com/Kartikborade80",
                founder_portfolio="https://kartik-borade-portfolio.vercel.app/",
                company_email="kartikborade2006@gmail.com",
                company_phone="+91 8010374800",
                company_address="Pune, Maharashtra, India",
                stats_projects_delivered="100%",
                stats_institutions_served="Diploma & Degree",
                stats_on_time_rate="On-Time",
                stats_mentor_count="1-on-1",
            )
        )

    else:
        if site.company_phone == "+91 98230 45120":
            site.company_phone = "+91 8010374800"
        if site.founder_phone == "+91 98230 45120":
            site.founder_phone = "+91 8010374800"
        if site.founder_title == "Founder & Chief Systems Architect":
            site.founder_title = "Founder, StudentForge Technology"
        if site.founder_linkedin in ("", "https://linkedin.com/in/studentforge-founder"):
            site.founder_linkedin = "https://www.linkedin.com/in/kartikborade/"
        if not site.founder_github:
            site.founder_github = "https://github.com/Kartikborade80"
        if not getattr(site, "founder_portfolio", ""):
            site.founder_portfolio = "https://kartik-borade-portfolio.vercel.app/"

    # 2. Core Service Packages
    packages_seed = [
        {
            "slug": "starter-mini-project",
            "name": "Starter Mini-Project",
            "tagline": "Clean, well-structured build for semester & diploma mini-projects",
            "description": "Ideal for semester submissions and pair mini-projects needing clean UI, database persistence, and GitHub handover.",
            "price_inr": 2999,
            "duration_days": 10,
            "max_team_size": 2,
            "badge": "Semester & Mini",
            "is_popular": False,
            "sort_order": 1,
            "features": [
                "Custom responsive frontend + Python FastAPI backend",
                "PostgreSQL relational schema & validation",
                "Private GitHub repository transfer",
                "Clean setup README & architecture overview",
                "1 live developer walkthrough session",
                "Student dashboard milestone tracking",
            ],
            "deliverables": [
                "Full Source Code",
                "GitHub Repository",
                "Database Schema & Seed",
                "Setup & Run Guide",
            ],
        },
        {
            "slug": "diploma-core-pro",
            "name": "Diploma Core Pro",
            "tagline": "Complete final-year diploma build with deployment & documentation",
            "description": "Tailored for Polytechnic / Diploma Computer, IT, and E&TC teams with role-based auth, cloud deployment, report & PPT.",
            "price_inr": 5999,
            "duration_days": 18,
            "max_team_size": 4,
            "badge": "Diploma Choice",
            "is_popular": False,
            "sort_order": 2,
            "features": [
                "Full-stack web or mobile dashboard architecture",
                "JWT authentication & role-based access control",
                "Live cloud deployment with HTTPS domain",
                "MSBTE / Autonomous formatted report & PPT",
                "Up to 4 team member dashboard logins",
                "2 live code explanation & viva prep calls",
            ],
            "deliverables": [
                "Production Source Code",
                "Live Hosted URL",
                "Project Report (DOCX/PDF)",
                "Presentation Deck (PPTX)",
            ],
        },
        {
            "slug": "degree-capstone-fullstack",
            "name": "Degree Capstone Full-Stack",
            "tagline": "Industry-grade B.E. / B.Tech / MCA capstone with custom domain",
            "description": "Flagship degree engineering package with Next.js + FastAPI + PostgreSQL, custom domain SSL, UML/ER diagrams, and dedicated architect.",
            "price_inr": 9999,
            "duration_days": 25,
            "max_team_size": 4,
            "badge": "Most Popular",
            "is_popular": True,
            "sort_order": 3,
            "features": [
                "Dedicated Senior Full-Stack Architect",
                "Production Next.js + Python FastAPI + PostgreSQL",
                "Custom domain setup + SSL & CI/CD pipeline",
                "Automated testing + OpenAPI Swagger docs",
                "IEEE-style blackbook + UML/DFD/ER diagrams",
                "3 live code mastery & mock viva sessions",
            ],
            "deliverables": [
                "Full GitHub Org/Repo",
                "Custom Domain & Live App",
                "UML/ER Diagrams & Blackbook",
                "Demo Video & Viva Kit",
            ],
        },
        {
            "slug": "ai-ieee-enterprise",
            "name": "AI & IEEE Research Enterprise",
            "tagline": "Custom AI/ML, LLM, IoT, or IEEE paper implementation suite",
            "description": "Engineered for B.Tech, M.Tech, and MCA research teams implementing deep learning, RAG/LLM workflows, computer vision, or hardware-cloud IoT.",
            "price_inr": 14999,
            "duration_days": 32,
            "max_team_size": 5,
            "badge": "AI & Research",
            "is_popular": False,
            "sort_order": 4,
            "features": [
                "Custom ML/DL/LLM model training or inference pipeline",
                "Interactive web analytics dashboard + FastAPI gateway",
                "IEEE base-paper implementation & benchmarks",
                "Research paper draft support + evaluation charts",
                "Up to 5 team member dashboard accounts",
                "Priority 1-on-1 mentorship & deployment",
            ],
            "deliverables": [
                "Trained Model & Notebooks",
                "Full-Stack Web Platform",
                "IEEE Paper & Benchmark Docs",
                "Priority Mentor Support",
            ],
        },
    ]

    for p_data in packages_seed:
        if not db.query(Package).filter(Package.slug == p_data["slug"]).first():
            db.add(Package(**p_data))

    # 3. Essential FAQs
    if db.query(FAQ).count() == 0:
        db.add_all([
            FAQ(
                question="How do I receive my Student User ID and password setup link?",
                answer="Immediately after selecting a package and submitting your project request, our system emails your Unique Student User ID and a secure single-use password setup link to your registered email.",
                sort_order=1,
            ),
            FAQ(
                question="Can my project team members also log in to see notifications?",
                answer="Yes. Add teammates during submission or anytime from your Student Dashboard. Each teammate receives their own Unique User ID and password setup email so updates and announcements appear in their dashboard.",
                sort_order=2,
            ),
            FAQ(
                question="Do we receive GitHub repo access, live domains, and invoices?",
                answer="Yes. Your dashboard provides live milestone progress, GitHub repository links, deployed domain details, assigned developer contacts, downloadable PDF invoices, and uploaded documentation.",
                sort_order=3,
            ),
        ])

    # 4. Secure Primary Administrator Account (configured via env)
    admin_email = settings.SEED_ADMIN_EMAIL.lower().strip()
    admin = db.query(User).filter(User.role == "ADMIN").first()
    if not admin and admin_email:
        db.add(
            User(
                user_code="ADM-2026-001",
                email=admin_email,
                password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
                role="ADMIN",
                full_name="Kartik Borade (Administrator)",
                phone="+91 8010374800",
                college="StudentForge Technology HQ",
                degree_program="Administration",
                is_active=True,
                password_set_at=datetime.now(timezone.utc),
            )
        )
    elif admin and admin.phone == "+91 98230 45120":
        admin.phone = "+91 8010374800"

    db.commit()


def ensure_tables_and_seed() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        init_and_seed(db)


if __name__ == "__main__":
    ensure_tables_and_seed()
    print("StudentForge PostgreSQL database initialized cleanly.")
