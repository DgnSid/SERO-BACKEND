-- Migration 007: Chat messages between patient and professional

CREATE TABLE IF NOT EXISTS messages (
  id                      UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  consultation_request_id UUID NOT NULL REFERENCES consultation_requests(id) ON DELETE CASCADE,
  sender_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content                 TEXT NOT NULL,
  created_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_consultation ON messages(consultation_request_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender      ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at  ON messages(created_at);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Participants of an accepted consultation can read messages
CREATE POLICY "participant_read_messages" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM consultation_requests cr
      WHERE cr.id = consultation_request_id
        AND (cr.patient_id = auth.uid() OR cr.professional_id = auth.uid())
        AND cr.status = 'accepted'
    )
  );

-- Participants can send messages
CREATE POLICY "participant_send_messages" ON messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM consultation_requests cr
      WHERE cr.id = consultation_request_id
        AND (cr.patient_id = auth.uid() OR cr.professional_id = auth.uid())
        AND cr.status = 'accepted'
    )
  );
