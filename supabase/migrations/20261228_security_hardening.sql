-- Security hardening: a shared rate limiter and storage bucket limits.
-- Safe to run more than once.

-- ── Rate limiting shared by every serverless instance ─────────────────────────
-- An in-memory counter is per instance and resets on every cold start, so on Vercel it
-- barely limits anything. This table is the one counter all instances share.
-- Keys are "<bucket>:<sha256 hex>", so no raw IP address or email is stored.
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key          TEXT PRIMARY KEY CHECK (length(key) <= 200),
  window_start TIMESTAMPTZ NOT NULL,
  hits         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS rate_limits_window_start_idx ON public.rate_limits (window_start);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rate_limits_service_role ON public.rate_limits;
CREATE POLICY rate_limits_service_role ON public.rate_limits FOR ALL
  USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- Counts one hit for p_key in a fixed window and says whether it is within p_max.
-- One atomic upsert, so concurrent requests cannot both slip under the limit.
CREATE OR REPLACE FUNCTION public.rate_limit_hit(p_key TEXT, p_window_seconds INTEGER, p_max INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now    TIMESTAMPTZ := clock_timestamp();
  v_window INTERVAL;
  v_start  TIMESTAMPTZ;
  v_hits   INTEGER;
BEGIN
  IF p_key IS NULL OR length(p_key) = 0 OR length(p_key) > 200
     OR p_window_seconds IS NULL OR p_window_seconds < 1 OR p_window_seconds > 86400
     OR p_max IS NULL OR p_max < 1 THEN
    RAISE EXCEPTION 'rate_limit_hit: invalid arguments';
  END IF;
  v_window := make_interval(secs => p_window_seconds);

  INSERT INTO public.rate_limits AS r (key, window_start, hits)
  VALUES (p_key, v_now, 1)
  ON CONFLICT (key) DO UPDATE SET
    window_start = CASE WHEN r.window_start <= v_now - v_window THEN v_now ELSE r.window_start END,
    hits         = CASE WHEN r.window_start <= v_now - v_window THEN 1 ELSE r.hits + 1 END
  RETURNING r.window_start, r.hits INTO v_start, v_hits;

  RETURN jsonb_build_object(
    'allowed', v_hits <= p_max,
    'hits', v_hits,
    'retry_after', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_start + v_window - v_now))))::INTEGER
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rate_limit_hit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_hit(TEXT, INTEGER, INTEGER) TO service_role;

-- ── Storage limits ─────────────────────────────────────────────────────────────
-- media is public (site images): images only, 5 MB. SVG is left out because it can carry script.
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']
WHERE id = 'media';

-- applications is private (CVs). The API checks type and magic bytes; this caps the size.
UPDATE storage.buckets
SET file_size_limit = 4194304
WHERE id = 'applications';
