/**
 * The signed-in staff member's photo (or initials) and name for the admin shell.
 * Loaded once per tab from /api/admin/profile and cached in sessionStorage; the profile page
 * calls refreshAdminMe() after saving so the new photo shows straight away.
 */
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "ojt-admin-me";
const EVENT = "ojt-admin-me";

export function initials(name = "", email = "") {
  const source = String(name || email.split("@")[0] || "?").trim();
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Only https or site-relative images are shown. */
export function safeAvatarUrl(url) {
  const value = String(url ?? "").trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(value) || (/^\/[^/\\]/.test(value) && !value.includes("..")) ? value : "";
}

export function refreshAdminMe(me) {
  try {
    if (me) window.sessionStorage.setItem(KEY, JSON.stringify(me));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage unavailable: the next page load fetches it again.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: me ?? null }));
}

export function useAdminMe() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    let cancelled = false;
    try {
      const cached = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
      if (cached) setMe(cached);
    } catch {
      // ignore a corrupt cache entry
    }
    fetch("/api/admin/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const next = { name: data.profile?.full_name || "", email: data.email || "", avatar: data.profile?.avatar_url || "", title: data.profile?.job_title || "" };
        setMe(next);
        try {
          window.sessionStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      })
      .catch(() => null);
    const onChange = (event) => event.detail && setMe(event.detail);
    window.addEventListener(EVENT, onChange);
    return () => {
      cancelled = true;
      window.removeEventListener(EVENT, onChange);
    };
  }, []);
  return me;
}

export function Avatar({ name, email, src, size = 36 }) {
  const [broken, setBroken] = useState(false);
  const url = safeAvatarUrl(src);
  useEffect(() => setBroken(false), [url]);
  return (
    <span className="ojt-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden="true">
      {url && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- any https host the staff member chose
        <img src={url} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        initials(name, email)
      )}
    </span>
  );
}

/** Photo + name linking to the profile page. */
export default function AdminUserChip({ me, compact = false, onNavigate }) {
  const label = me?.name || me?.email || "My profile";
  return (
    <Link href="/admin/profile" className={`ojt-admin-user${compact ? " ojt-admin-user--compact" : ""}`} onClick={onNavigate} aria-label={`My profile: ${label}`}>
      <Avatar name={me?.name} email={me?.email} src={me?.avatar} size={compact ? 34 : 38} />
      {!compact && (
        <span className="ojt-admin-user__text">
          <strong>{label}</strong>
          <span>{me?.title || "View profile"}</span>
        </span>
      )}
    </Link>
  );
}
