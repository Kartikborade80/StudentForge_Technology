-- StudentForge Technology — Supabase Row-Level Security (RLS) & Privileges
-- Enforces strict database-level tenant isolation and public catalog read rules.

-- Enable RLS across ALL tables in public schema
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_setup_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.developers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.showcase_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public Catalog Read-Only Policies (Data API safe exposure)
DROP POLICY IF EXISTS "public_read_active_packages" ON public.packages;
CREATE POLICY "public_read_active_packages"
  ON public.packages FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "public_read_published_showcase" ON public.showcase_projects;
CREATE POLICY "public_read_published_showcase"
  ON public.showcase_projects FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_site_settings" ON public.site_settings;
CREATE POLICY "public_read_site_settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_published_faqs" ON public.faqs;
CREATE POLICY "public_read_published_faqs"
  ON public.faqs FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "public_read_active_developers" ON public.developers;
CREATE POLICY "public_read_active_developers"
  ON public.developers FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Tenant Isolation Policies (for direct authenticated Supabase client or app.current_user_id session setting)
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.current_app_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    NULLIF(current_setting('app.current_user_id', true), '')::uuid,
    auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION private.is_project_participant(target_project_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_requests pr
    WHERE pr.id = target_project_id
      AND pr.student_id = (SELECT private.current_app_user_id())
  ) OR EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE tm.project_id = target_project_id
      AND tm.user_id = (SELECT private.current_app_user_id())
  );
$$;

REVOKE EXECUTE ON FUNCTION private.is_project_participant(uuid) FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "users_read_self" ON public.users;
CREATE POLICY "users_read_self"
  ON public.users FOR SELECT
  TO authenticated
  USING (id = (SELECT private.current_app_user_id()));

DROP POLICY IF EXISTS "projects_read_participant" ON public.project_requests;
CREATE POLICY "projects_read_participant"
  ON public.project_requests FOR SELECT
  TO authenticated
  USING (
    student_id = (SELECT private.current_app_user_id())
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.project_id = project_requests.id
        AND tm.user_id = (SELECT private.current_app_user_id())
    )
  );

DROP POLICY IF EXISTS "milestones_read_participant" ON public.project_milestones;
CREATE POLICY "milestones_read_participant"
  ON public.project_milestones FOR SELECT
  TO authenticated
  USING ((SELECT private.is_project_participant(project_id)));

DROP POLICY IF EXISTS "documents_read_participant" ON public.project_documents;
CREATE POLICY "documents_read_participant"
  ON public.project_documents FOR SELECT
  TO authenticated
  USING ((SELECT private.is_project_participant(project_id)));

DROP POLICY IF EXISTS "invoices_read_own" ON public.invoices;
CREATE POLICY "invoices_read_own"
  ON public.invoices FOR SELECT
  TO authenticated
  USING (student_id = (SELECT private.current_app_user_id()));

DROP POLICY IF EXISTS "notifications_read_scoped" ON public.notifications;
CREATE POLICY "notifications_read_scoped"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (
    scope = 'GLOBAL'
    OR (scope = 'USER' AND user_id = (SELECT private.current_app_user_id()))
    OR (scope = 'PROJECT' AND (SELECT private.is_project_participant(project_id)))
  );
