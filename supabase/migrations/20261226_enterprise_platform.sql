-- Incremental, non-destructive migration for enterprise RBAC, staff, profiles,
-- email templates/logs, notifications, reminders, and immutable audit logs.
-- Safe to run multiple times (idempotent).

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ── RBAC tables ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rbac_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  description TEXT,
  is_system   BOOLEAN NOT NULL DEFAULT FALSE,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DROP TRIGGER IF EXISTS rbac_roles_updated ON rbac_roles;
CREATE TRIGGER rbac_roles_updated BEFORE UPDATE ON rbac_roles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS permissions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key          TEXT UNIQUE NOT NULL,
  module       TEXT NOT NULL,
  action       TEXT NOT NULL,
  label        TEXT NOT NULL,
  description  TEXT,
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions(module);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id       UUID NOT NULL REFERENCES rbac_roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS user_role_assignments (
  user_id     UUID NOT NULL,
  role_id     UUID NOT NULL REFERENCES rbac_roles(id) ON DELETE CASCADE,
  assigned_by UUID,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);
CREATE INDEX IF NOT EXISTS idx_user_role_assignments_user ON user_role_assignments(user_id);

CREATE TABLE IF NOT EXISTS user_permission_overrides (
  user_id       UUID NOT NULL,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  effect        TEXT NOT NULL CHECK (effect IN ('allow', 'deny')),
  reason        TEXT,
  assigned_by   UUID,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, permission_id)
);
CREATE INDEX IF NOT EXISTS idx_user_perm_overrides_user ON user_permission_overrides(user_id);

-- ── Staff profiles & user preferences ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS staff_profiles (
  user_id        UUID PRIMARY KEY,
  email          TEXT UNIQUE NOT NULL,
  full_name      TEXT,
  job_title      TEXT,
  department     TEXT,
  phone          TEXT,
  bio            TEXT,
  avatar_url     TEXT,
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('invited', 'active', 'suspended', 'deactivated')),
  last_active_at TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_status ON staff_profiles(status);
CREATE INDEX IF NOT EXISTS idx_staff_profiles_department ON staff_profiles(department);
DROP TRIGGER IF EXISTS staff_profiles_updated ON staff_profiles;
CREATE TRIGGER staff_profiles_updated BEFORE UPDATE ON staff_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id              UUID PRIMARY KEY,
  email_notifications  BOOLEAN NOT NULL DEFAULT TRUE,
  in_app_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  application_alerts   BOOLEAN NOT NULL DEFAULT TRUE,
  contact_alerts       BOOLEAN NOT NULL DEFAULT TRUE,
  security_alerts      BOOLEAN NOT NULL DEFAULT TRUE,
  reminder_emails      BOOLEAN NOT NULL DEFAULT TRUE,
  marketing_opt_in     BOOLEAN NOT NULL DEFAULT FALSE,
  digest_frequency     TEXT NOT NULL DEFAULT 'instant' CHECK (digest_frequency IN ('instant', 'daily', 'weekly', 'off')),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DROP TRIGGER IF EXISTS user_preferences_updated ON user_preferences;
CREATE TRIGGER user_preferences_updated BEFORE UPDATE ON user_preferences FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── Email templates & delivery logs ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_templates (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key          TEXT UNIQUE NOT NULL,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'system',
  subject      TEXT NOT NULL,
  html_body    TEXT NOT NULL,
  text_body    TEXT NOT NULL,
  action_label TEXT,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by   UUID,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
DROP TRIGGER IF EXISTS email_templates_updated ON email_templates;
CREATE TRIGGER email_templates_updated BEFORE UPDATE ON email_templates FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS email_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE,
  template_key    TEXT,
  reference       TEXT,
  recipient       TEXT NOT NULL,
  subject         TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('queued', 'accepted', 'skipped_unconfigured', 'retrying', 'failed')),
  provider_id     TEXT,
  error_message   TEXT,
  attempts        INT NOT NULL DEFAULT 1,
  max_attempts    INT NOT NULL DEFAULT 3,
  next_retry_at   TIMESTAMPTZ,
  metadata        JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_logs_status_retry ON email_logs(status, next_retry_at);
CREATE INDEX IF NOT EXISTS idx_email_logs_recipient ON email_logs(recipient);
CREATE INDEX IF NOT EXISTS idx_email_logs_created_at ON email_logs(created_at DESC);
DROP TRIGGER IF EXISTS email_logs_updated ON email_logs;
CREATE TRIGGER email_logs_updated BEFORE UPDATE ON email_logs FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── Notifications & scheduled reminders ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID,
  target_role TEXT,
  type        TEXT NOT NULL DEFAULT 'system',
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  link        TEXT,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  read_at     TIMESTAMPTZ,
  dedupe_key  TEXT UNIQUE,
  metadata    JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_role ON notifications(target_role, created_at DESC);

CREATE TABLE IF NOT EXISTS reminders (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID,
  title         TEXT NOT NULL,
  message       TEXT NOT NULL,
  target_type   TEXT,
  target_id     TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  channel       TEXT NOT NULL DEFAULT 'both' CHECK (channel IN ('in_app', 'email', 'both')),
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  attempts      INT NOT NULL DEFAULT 0,
  last_error    TEXT,
  dedupe_key    TEXT UNIQUE,
  sent_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders(status, scheduled_for);
DROP TRIGGER IF EXISTS reminders_updated ON reminders;
CREATE TRIGGER reminders_updated BEFORE UPDATE ON reminders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── Non-destructive enhancements to existing tables ──────────────────────────
ALTER TABLE applications ADD COLUMN IF NOT EXISTS reference TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS decision_note TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS updated_by UUID;
CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_reference ON applications(reference) WHERE reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_applications_status_created ON applications(status, created_at DESC);

ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS reference TEXT;
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS reviewed_by UUID;
CREATE UNIQUE INDEX IF NOT EXISTS idx_contact_messages_reference ON contact_messages(reference) WHERE reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created ON contact_messages(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_table_actor ON audit_log(table_name, actor_id);

-- ── Protect audit_log against tampering ──────────────────────────────────────
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only and cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_log_immutable ON audit_log;
CREATE TRIGGER audit_log_immutable
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

-- ── Row Level Security (service_role only; API enforces RBAC) ────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'rbac_roles','permissions','role_permissions','user_role_assignments',
    'user_permission_overrides','staff_profiles','user_preferences',
    'email_templates','email_logs','notifications','reminders'
  ])
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I_service_role ON %I', t, t);
    EXECUTE format('CREATE POLICY %I_service_role ON %I FOR ALL USING (auth.role() = ''service_role'') WITH CHECK (auth.role() = ''service_role'')', t, t);
  END LOOP;
END $$;

-- ── Session revocation (used by "Sign out all sessions", suspend, deactivate) ─
-- supabase.auth.admin.signOut() needs the user's own JWT, so revoking another user's sessions
-- by id requires deleting their rows in auth.sessions (refresh tokens cascade). Only the
-- service role may execute this function.
CREATE OR REPLACE FUNCTION public.revoke_user_sessions(target_user UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE removed INTEGER;
BEGIN
  DELETE FROM auth.sessions WHERE user_id = target_user;
  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_user_sessions(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_user_sessions(UUID) TO service_role;
