-- OKYERE JAY TECHNOLOGIES: leadership profile links, company profile settings and Cal.com bookings.
-- Run in the Supabase SQL editor after docs/cms-schema.sql and 20261226_enterprise_platform.sql.
-- Idempotent: safe to run more than once. Non-destructive: only adds columns and a table.

-- ── Team: public contact details and social profiles (shown on /leadership) ──
ALTER TABLE team ADD COLUMN IF NOT EXISTS email         TEXT;
ALTER TABLE team ADD COLUMN IF NOT EXISTS linkedin_url  TEXT;
ALTER TABLE team ADD COLUMN IF NOT EXISTS x_url         TEXT;
ALTER TABLE team ADD COLUMN IF NOT EXISTS github_url    TEXT;
ALTER TABLE team ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE team ADD COLUMN IF NOT EXISTS website_url   TEXT;

-- ── Bookings received from the Cal.com webhook (/api/webhooks/cal) ─────────────
CREATE TABLE IF NOT EXISTS bookings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cal_uid           TEXT UNIQUE NOT NULL,
  status            TEXT NOT NULL DEFAULT 'confirmed'
                    CHECK (status IN ('confirmed', 'rescheduled', 'cancelled')),
  title             TEXT,
  start_time        TIMESTAMPTZ,
  end_time          TIMESTAMPTZ,
  attendee_name     TEXT,
  attendee_email    TEXT,
  attendee_timezone TEXT,
  notes             TEXT,
  location          TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS bookings_start_time_idx ON bookings (start_time DESC);
DROP TRIGGER IF EXISTS bookings_updated ON bookings;
CREATE TRIGGER bookings_updated BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Service role only, like every other table: the API enforces RBAC.
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS bookings_service_role ON bookings;
CREATE POLICY bookings_service_role ON bookings FOR ALL
  USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');
