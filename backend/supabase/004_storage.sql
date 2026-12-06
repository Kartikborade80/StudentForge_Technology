-- StudentForge Technology — Private Supabase Storage Bucket & Policies
-- Creates a private 'project-documents' bucket for project abstracts, reports, PPTs, and source archives.

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('project-documents', 'project-documents', false, 26214400)
ON CONFLICT (id) DO NOTHING;

-- Restrict direct client uploads/reads; backend FastAPI accesses Storage securely via service_role
-- Authenticated users may only access objects explicitly granted via signed URLs or backend proxy.
DROP POLICY IF EXISTS "service_role_full_access_project_documents" ON storage.objects;
CREATE POLICY "service_role_full_access_project_documents"
  ON storage.objects FOR ALL
  TO service_role
  USING (bucket_id = 'project-documents')
  WITH CHECK (bucket_id = 'project-documents');
