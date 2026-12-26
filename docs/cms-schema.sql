-- OKYERE JAY TECHNOLOGIES — Supabase CMS Schema
-- Run in the Supabase SQL editor on your project.
-- After running: also run supabase/migrations/20261226_enterprise_platform.sql, seed, then grant
-- your first admin with:  pnpm seed:supabase -- --bootstrap-admin you@example.org
-- NEVER grant roles via user_metadata (raw_user_meta_data): users can edit it themselves.

-- ── Helper: updated_at auto-update ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ── site_settings ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_settings (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key        TEXT UNIQUE NOT NULL,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS site_settings_updated ON site_settings;
CREATE TRIGGER site_settings_updated BEFORE UPDATE ON site_settings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── services ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         TEXT UNIQUE NOT NULL,
  title        TEXT NOT NULL,
  short_title  TEXT,
  icon         TEXT DEFAULT 'layers',
  summary      TEXT,
  intro        TEXT,
  capabilities JSONB DEFAULT '[]',
  related      JSONB DEFAULT '[]',
  image_url    TEXT,
  sort_order   INT DEFAULT 0,
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS services_updated ON services;
CREATE TRIGGER services_updated BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── projects ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  service     TEXT REFERENCES services(slug) ON DELETE SET NULL,
  image_url   TEXT,
  image_alt   TEXT,
  summary     TEXT,
  scope       JSONB DEFAULT '[]',
  sample      BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS projects_updated ON projects;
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
DROP TRIGGER IF EXISTS posts_updated ON posts;
CREATE TRIGGER posts_updated BEFORE UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── team ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS team (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT,
  bio         TEXT,
  photo_url   TEXT,
  placeholder BOOLEAN DEFAULT FALSE,
  sort_order  INT DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS team_updated ON team;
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
DROP TRIGGER IF EXISTS partners_updated ON partners;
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
DROP TRIGGER IF EXISTS gallery_updated ON gallery;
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
  closes_at   DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS roles_updated ON open_roles;
CREATE TRIGGER roles_updated BEFORE UPDATE ON open_roles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── applications ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS applications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  role        TEXT,
  cover       TEXT,
  cv_filename TEXT,
  cv_path     TEXT,
  status      TEXT DEFAULT 'new' CHECK (status IN ('new','reviewed','shortlisted','rejected','archived')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- ── contact_messages ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  subject    TEXT,
  message    TEXT NOT NULL,
  status     TEXT DEFAULT 'new' CHECK (status IN ('new','reviewed','archived')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS contact_messages_updated ON contact_messages;
CREATE TRIGGER contact_messages_updated BEFORE UPDATE ON contact_messages FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── impact_figures ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS impact_figures (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label       TEXT UNIQUE NOT NULL,
  value       TEXT NOT NULL,
  section     TEXT,
  note        TEXT,
  placeholder BOOLEAN DEFAULT TRUE,
  sort_order  INT DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS impact_figures_updated ON impact_figures;
CREATE TRIGGER impact_figures_updated BEFORE UPDATE ON impact_figures FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── audit_log ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id   UUID,
  actor_email TEXT,
  actor_role TEXT,
  action     TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id  TEXT,
  summary    TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Backfill missing columns for pre-existing deployments ────────────────────
ALTER TABLE services ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT 'layers';
ALTER TABLE services ADD COLUMN IF NOT EXISTS capabilities JSONB DEFAULT '[]';
ALTER TABLE services ADD COLUMN IF NOT EXISTS related JSONB DEFAULT '[]';
ALTER TABLE services ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE team ADD COLUMN IF NOT EXISTS placeholder BOOLEAN DEFAULT FALSE;
ALTER TABLE open_roles ADD COLUMN IF NOT EXISTS closes_at DATE;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cv_path TEXT;
ALTER TABLE impact_figures ADD COLUMN IF NOT EXISTS section TEXT;
ALTER TABLE impact_figures ADD COLUMN IF NOT EXISTS placeholder BOOLEAN DEFAULT TRUE;
ALTER TABLE impact_figures ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- ── Row Level Security (service_role writes; public reads on published content) ─
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'site_settings','services','projects','posts','team','partners','gallery',
    'open_roles','applications','contact_messages','impact_figures','audit_log'
  ])
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I_service_role ON %I', t, t);
    EXECUTE format('CREATE POLICY %I_service_role ON %I FOR ALL USING (auth.role() = ''service_role'') WITH CHECK (auth.role() = ''service_role'')', t, t);
  END LOOP;
END $$;

-- ── Storage buckets ──────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('applications', 'applications', false) ON CONFLICT (id) DO NOTHING;
