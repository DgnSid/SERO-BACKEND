-- Migration 009: Digital prescriptions with QR code token verification

CREATE TABLE IF NOT EXISTS prescriptions (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_request_id  UUID NOT NULL REFERENCES consultation_requests(id) ON DELETE CASCADE,
  professional_id          UUID NOT NULL,
  patient_id               UUID NOT NULL,
  patient_name             TEXT NOT NULL DEFAULT '',
  patient_dob              DATE,
  professional_name        TEXT NOT NULL DEFAULT '',
  professional_specialty   TEXT NOT NULL DEFAULT '',
  professional_order_number TEXT NOT NULL DEFAULT '',
  professional_workplace   TEXT NOT NULL DEFAULT '',
  medications              JSONB NOT NULL DEFAULT '[]',
  notes                    TEXT,
  verify_token             TEXT NOT NULL UNIQUE,
  dispensed                BOOLEAN NOT NULL DEFAULT FALSE,
  issued_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast token lookup (pharmacy verification)
CREATE INDEX IF NOT EXISTS prescriptions_verify_token_idx ON prescriptions(verify_token);

-- RLS
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;

-- Professional can CRUD their own prescriptions
CREATE POLICY "professional_manage_prescriptions"
  ON prescriptions
  FOR ALL
  USING (professional_id = auth.uid())
  WITH CHECK (professional_id = auth.uid());

-- Patient can read their own prescriptions
CREATE POLICY "patient_read_prescriptions"
  ON prescriptions
  FOR SELECT
  USING (patient_id = auth.uid());

-- Public token-based read (for pharmacy verification — service role bypasses RLS anyway)
-- The pharmacy endpoint uses supabaseAdmin (service role) so no additional policy needed.
