-- OKYERE JAY TECHNOLOGIES — Supabase CMS Schema
-- Run in the Supabase SQL editor on your project.
-- After running: set user roles via user_metadata in Supabase Auth
--   e.g.  UPDATE auth.users SET raw_user_meta_data = '{"role":"admin"}' WHERE email = '...';

-- ── Enable Row Level Security everywhere ─────────────────────────────────────
-- All tables use service-role key for writes (from API routes only).
-- The anon key is only used for auth.

-- ── Helper: updated_at auto-update ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ── services ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         TEXT UNIQUE NOT NULL,
  title        TEXT NOT NULL,
  short_title  TEXT,
  summary      TEXT,
  intro        TEXT,
  sort_order   INT DEFAULT 0,
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER services_updated BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── projects ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  service     TEXT REFERENCES services(slug),
  image_url   TEXT,
  image_alt   TEXT,
  summary     TEXT,
  scope       JSONB DEFAULT '[]',
  sample      BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER projects_updated BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── posts ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  category    TEXT,
  image_url   TEXT,
  image_alt   TEXT,
  summary     TEXT,
  body        JSONB DEFAULT '[]',
  sample      BOOLEAN DEFAULT FALSE,
  author      TEXT,
  date        DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER posts_updated BEFORE UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── team ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS team (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT,
  bio         TEXT,
  photo_url   TEXT,
  sort_order  INT DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER team_updated BEFORE UPDATE ON team FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── partners ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS partners (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  type        TEXT CHECK (type IN ('partner','client')),
  logo_url    TEXT,
  website     TEXT,
  placeholder BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER partners_updated BEFORE UPDATE ON partners FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── gallery ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gallery (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url   TEXT NOT NULL,
  alt         TEXT NOT NULL,
  caption     TEXT,
  category    TEXT,
  placeholder BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER gallery_updated BEFORE UPDATE ON gallery FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── open_roles ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS open_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  dept        TEXT,
  type        TEXT,
  location    TEXT,
  summary     TEXT,
  body        JSONB DEFAULT '[]',
  sample      BOOLEAN DEFAULT FALSE,
  active      BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER roles_updated BEFORE UPDATE ON open_roles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── applications ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS applications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  role        TEXT,
  cover       TEXT,
  cv_filename TEXT,
  status      TEXT DEFAULT 'new' CHECK (status IN ('new','reviewed','shortlisted','rejected')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
-- RLS: HR and admin can read; nobody can insert via admin API (insert via apply form API route)
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY applications_service_role ON applications USING (auth.role() = 'service_role');

-- ── impact_figures ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS impact_figures (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label       TEXT NOT NULL,
  value       TEXT NOT NULL,
  note        TEXT,
  sort_order  INT DEFAULT 0
);

-- ── Row Level Security for other tables (service_role only) ──────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['services','projects','posts','team','partners','gallery','open_roles','impact_figures'])
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I_service_role ON %I USING (auth.role() = ''service_role'')', t, t);
  END LOOP;
END $$;
