-- Migration 005: Add 'cancelled' status to consultation_requests

ALTER TABLE consultation_requests
  DROP CONSTRAINT IF EXISTS consultation_requests_status_check;

ALTER TABLE consultation_requests
  ADD CONSTRAINT consultation_requests_status_check
  CHECK (status IN ('pending', 'accepted', 'refused', 'cancelled'));

-- RLS: patient can cancel their own pending requests
CREATE POLICY "patient_cancel_own_request" ON consultation_requests
  FOR UPDATE
  USING (patient_id = auth.uid() AND status = 'pending')
  WITH CHECK (status = 'cancelled');
