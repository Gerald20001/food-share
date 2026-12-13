ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS weight_kg numeric(9,3) CHECK (weight_kg > 0);

-- Snapshot the listing weight when a pickup completes, before any later edits.
ALTER TABLE reservations
  ADD COLUMN IF NOT EXISTS collected_weight_kg numeric(9,3) CHECK (collected_weight_kg > 0);
