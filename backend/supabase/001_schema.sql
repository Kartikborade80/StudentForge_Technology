-- StudentForge Technology — Fresh Supabase PostgreSQL Schema
-- Run in a brand-new Supabase project SQL Editor (do not modify unrelated databases).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users & Authentication
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_code text NOT NULL UNIQUE,
  email text NOT NULL UNIQUE,
  password_hash text,
  role text NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('ADMIN', 'STUDENT', 'TEAM_MEMBER', 'DEVELOPER')),
  full_name text NOT NULL,
  phone text,
  college text,
  degree_program text,
  semester text,
  is_active boolean NOT NULL DEFAULT true,
  mfa_enabled boolean NOT NULL DEFAULT false,
  mfa_secret text,
  mfa_email_code_hash text,
  mfa_email_code_expires_at timestamptz,
  failed_login_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  token_version integer NOT NULL DEFAULT 1,
  password_set_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_user_code ON public.users (user_code);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);

-- 2. Single-Use Password Setup / Reset Tokens
CREATE TABLE IF NOT EXISTS public.password_setup_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_password_setup_tokens_user_id ON public.password_setup_tokens (user_id);

-- 3. Service Packages
CREATE TABLE IF NOT EXISTS public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  price_inr numeric(12,2) NOT NULL CHECK (price_inr > 0),
  duration_days integer NOT NULL DEFAULT 14 CHECK (duration_days > 0),
  max_team_size integer NOT NULL DEFAULT 4 CHECK (max_team_size > 0),
  badge text,
  is_popular boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Company Developers / Mentors
CREATE TABLE IF NOT EXISTS public.developers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  role text NOT NULL,
  specialization text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  experience_years integer NOT NULL DEFAULT 3,
  bio text NOT NULL,
  github_url text,
  linkedin_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_developers_user_id ON public.developers (user_id);

-- 5. Student Project Requests & Active Builds
CREATE TABLE IF NOT EXISTS public.project_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  student_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  package_id uuid NOT NULL REFERENCES public.packages(id) ON DELETE RESTRICT,
  developer_id uuid REFERENCES public.developers(id) ON DELETE SET NULL,
  title text NOT NULL,
  category text NOT NULL,
  academic_level text NOT NULL,
  tech_stack text NOT NULL,
  description text NOT NULL,
  features_requested text NOT NULL DEFAULT '',
  target_deadline text,
  preferred_domain text,
  status text NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED', 'IN_REVIEW', 'IN_DEVELOPMENT', 'TESTING', 'COMPLETED', 'ON_HOLD')),
  progress_percent integer NOT NULL DEFAULT 10 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  payment_status text NOT NULL DEFAULT 'PAID' CHECK (payment_status IN ('PAID', 'PARTIAL', 'PENDING', 'REFUNDED')),
  github_repo_url text,
  github_branch text DEFAULT 'main',
  live_domain_url text,
  hosting_provider text,
  domain_expiry_info text,
  docs_url text,
  demo_video_url text,
  resource_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_requests_student_id ON public.project_requests (student_id);
CREATE INDEX IF NOT EXISTS idx_project_requests_package_id ON public.project_requests (package_id);
CREATE INDEX IF NOT EXISTS idx_project_requests_developer_id ON public.project_requests (developer_id);
CREATE INDEX IF NOT EXISTS idx_project_requests_status ON public.project_requests (status);

-- 6. Project Milestones
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.project_requests(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
  due_date text,
  completed_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project_id ON public.project_milestones (project_id);

-- 7. Project Team Members
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.project_requests(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  role_in_team text NOT NULL DEFAULT 'Co-Developer',
  roll_number text,
  added_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, email)
);

CREATE INDEX IF NOT EXISTS idx_team_members_project_id ON public.team_members (project_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON public.team_members (user_id);

-- 8. Invoices
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  project_id uuid NOT NULL REFERENCES public.project_requests(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subtotal_inr numeric(12,2) NOT NULL,
  gst_inr numeric(12,2) NOT NULL DEFAULT 0,
  total_inr numeric(12,2) NOT NULL,
  amount_paid_inr numeric(12,2) NOT NULL DEFAULT 0,
  balance_due_inr numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'PAID' CHECK (status IN ('PAID', 'PARTIAL', 'UNPAID')),
  notes text,
  issued_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON public.invoices (project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_student_id ON public.invoices (student_id);

-- 9. Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.project_requests(id) ON DELETE CASCADE,
  transaction_ref text NOT NULL UNIQUE,
  payment_method text NOT NULL,
  amount_inr numeric(12,2) NOT NULL CHECK (amount_inr >= 0),
  status text NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('SUCCESS', 'PENDING', 'FAILED')),
  paid_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_project_id ON public.payments (project_id);

-- 10. Project Documents / File Storage Metadata
CREATE TABLE IF NOT EXISTS public.project_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.project_requests(id) ON DELETE CASCADE,
  uploaded_by_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  doc_type text NOT NULL DEFAULT 'OTHER' CHECK (doc_type IN ('ABSTRACT', 'SYNOPSIS', 'REPORT', 'PPT', 'SOURCE_ARCHIVE', 'DIAGRAM', 'OTHER')),
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL,
  storage_backend text NOT NULL DEFAULT 'LOCAL' CHECK (storage_backend IN ('LOCAL', 'SUPABASE_STORAGE')),
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_documents_project_id ON public.project_documents (project_id);

-- 11. Notifications & Read Receipts
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'UPDATE' CHECK (type IN ('UPDATE', 'MILESTONE', 'ANNOUNCEMENT', 'RESOURCE', 'ALERT')),
  scope text NOT NULL DEFAULT 'PROJECT' CHECK (scope IN ('PROJECT', 'USER', 'GLOBAL')),
  project_id uuid REFERENCES public.project_requests(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  created_by_name text NOT NULL DEFAULT 'StudentForge Team',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_project_id ON public.notifications (project_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_scope ON public.notifications (scope);

CREATE TABLE IF NOT EXISTS public.notification_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_reads_user_id ON public.notification_reads (user_id);

-- 12. Public Showcase Completed Projects
CREATE TABLE IF NOT EXISTS public.showcase_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  short_summary text NOT NULL,
  full_description text NOT NULL,
  category text NOT NULL,
  academic_level text NOT NULL,
  client_college text NOT NULL,
  batch_year text NOT NULL DEFAULT '2025-26',
  completion_days integer NOT NULL DEFAULT 21,
  tech_stack jsonb NOT NULL DEFAULT '[]'::jsonb,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  metrics_highlight text NOT NULL,
  live_preview_url text,
  repo_preview_note text,
  cover_theme text NOT NULL DEFAULT 'violet',
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Site Settings & Founder Profile
CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY,
  company_name text NOT NULL,
  tagline text NOT NULL,
  hero_title text NOT NULL,
  hero_subtitle text NOT NULL,
  hero_cta_label text NOT NULL,
  about_headline text NOT NULL,
  about_mission text NOT NULL,
  about_vision text NOT NULL,
  about_story text NOT NULL,
  founder_name text NOT NULL,
  founder_title text NOT NULL,
  founder_bio text NOT NULL,
  founder_education text NOT NULL,
  founder_experience text NOT NULL,
  founder_quote text NOT NULL,
  founder_email text NOT NULL,
  founder_phone text NOT NULL,
  founder_linkedin text NOT NULL DEFAULT '',
  founder_github text NOT NULL DEFAULT '',
  founder_portfolio text NOT NULL DEFAULT '',
  company_email text NOT NULL,
  company_phone text NOT NULL,
  company_address text NOT NULL,
  stats_projects_delivered text NOT NULL,
  stats_institutions_served text NOT NULL,
  stats_on_time_rate text NOT NULL,
  stats_mentor_count text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 14. FAQs
CREATE TABLE IF NOT EXISTS public.faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  answer text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Contact Inquiries
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  academic_level text,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'REPLIED', 'ARCHIVED')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 16. Email Delivery Logs & Audit Trail
CREATE TABLE IF NOT EXISTS public.email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email text NOT NULL,
  to_name text NOT NULL,
  subject text NOT NULL,
  html_body text NOT NULL,
  text_body text NOT NULL,
  setup_link text,
  user_code text,
  status text NOT NULL DEFAULT 'QUEUED_LOCAL',
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_user_id ON public.audit_logs (actor_user_id);

CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  key varchar(255) PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
