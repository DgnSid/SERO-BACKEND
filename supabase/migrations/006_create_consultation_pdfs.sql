-- Migration 006: Store generated PDF references per consultation

CREATE TABLE IF NOT EXISTS consultation_pdfs (
  id                      UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  consultation_request_id UUID NOT NULL REFERENCES consultation_requests(id) ON DELETE CASCADE,
  professional_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name               TEXT NOT NULL,
  storage_path            TEXT NOT NULL,
  storage_url             TEXT NOT NULL,
  created_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consultation_pdfs_consultation ON consultation_pdfs(consultation_request_id);
CREATE INDEX IF NOT EXISTS idx_consultation_pdfs_professional ON consultation_pdfs(professional_id);

ALTER TABLE consultation_pdfs ENABLE ROW LEVEL SECURITY;

-- Professional can fully manage their own PDFs
CREATE POLICY "professional_manage_pdfs" ON consultation_pdfs
  FOR ALL USING (professional_id = auth.uid());

-- NOTE: Also create the storage bucket in Supabase dashboard:
--   Bucket name: consultation-pdfs
--   Public: false (use signed URLs)
