-- StudentForge Technology — Initial Public Content Seed SQL (PostgreSQL / Supabase)
-- Run after 001_schema.sql and 002_rls.sql in a fresh Supabase project.

INSERT INTO public.site_settings (
  id, company_name, tagline, hero_title, hero_subtitle, hero_cta_label,
  about_headline, about_mission, about_vision, about_story,
  founder_name, founder_title, founder_bio, founder_education, founder_experience,
  founder_quote, founder_email, founder_phone, founder_linkedin, founder_github, founder_portfolio,
  company_email, company_phone, company_address,
  stats_projects_delivered, stats_institutions_served, stats_on_time_rate, stats_mentor_count
) VALUES (
  'main',
  'StudentForge Technology',
  'Precision Engineering for Academic & Technical Innovation',
  'Full-stack engineering for academic projects',
  'StudentForge Technology partners with diploma and degree students across Computer Science, IT, AI/ML, IoT, and Cloud to build production-grade academic projects with real GitHub repos, live domains, and guided viva mentorship.',
  'Start Your Project',
  'Bridging Academic Foundations with Real-World Software Engineering',
  'To empower every diploma and engineering student with industry-grade project architecture, clean documented source code, real cloud deployments, and hands-on technical mentorship—replacing generic copy-paste templates with real engineering.',
  'To become the premier student engineering studio where academic ideas evolve into deployable, portfolio-ready software and intelligent hardware systems.',
  'StudentForge Technology was founded so diploma and degree teams can build real software architectures instead of buying broken templates. Our senior full-stack architects, AI engineers, and cloud mentors collaborate directly with student teams from ideation and GitHub versioning through live domain launch and final viva defense.',
  'Kartik Borade',
  'Founder, StudentForge Technology',
  'Full-stack systems architect and technical mentor specializing in scalable cloud applications, Python/FastAPI backends, Next.js platforms, and applied AI engineering. Dedicated to helping diploma and degree students ship real, verifiable software systems.',
  'Engineering & Full-Stack Architecture • Cloud & Python Systems',
  'Full-Stack & Cloud Engineering • Academic Technical Mentorship',
  'Your academic project should not end at the viva table—it should be the strongest engineering system on your GitHub profile and resume.',
  'kartikborade2006@gmail.com',
  '+91 8010374800',
  'https://www.linkedin.com/in/kartikborade/',
  'https://github.com/Kartikborade80',
  'https://kartik-borade-portfolio.vercel.app/',
  'kartikborade2006@gmail.com',
  '+91 8010374800',
  'Pune, Maharashtra, India',
  '100%', 'Diploma & Degree', 'On-Time', '1-on-1'
) ON CONFLICT (id) DO NOTHING;
