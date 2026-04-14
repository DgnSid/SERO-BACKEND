-- ──────────────────────────────────────────────
-- 004 : Consultation requests
-- ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS consultation_requests (
  id                  UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id          UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  professional_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  symptoms            TEXT        NOT NULL,
  patient_location_lat  FLOAT,
  patient_location_lng  FLOAT,
  status              TEXT        NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'accepted', 'refused')),
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consult_req_patient      ON consultation_requests(patient_id);
CREATE INDEX IF NOT EXISTS idx_consult_req_professional ON consultation_requests(professional_id);
CREATE INDEX IF NOT EXISTS idx_consult_req_status       ON consultation_requests(status);

ALTER TABLE consultation_requests ENABLE ROW LEVEL SECURITY;

-- Patient : créer et voir ses propres demandes
CREATE POLICY "patient_insert_own_request"
  ON consultation_requests FOR INSERT
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "patient_select_own_requests"
  ON consultation_requests FOR SELECT
  USING (auth.uid() = patient_id);

-- Professionnel : voir et modifier ses demandes reçues
CREATE POLICY "professional_select_own_requests"
  ON consultation_requests FOR SELECT
  USING (auth.uid() = professional_id);

CREATE POLICY "professional_update_own_requests"
  ON consultation_requests FOR UPDATE
  USING (auth.uid() = professional_id);

-- updated_at trigger (réutilise la fonction existante si elle existe, sinon la crée)
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_consultation_requests_updated_at
  BEFORE UPDATE ON consultation_requests
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();
