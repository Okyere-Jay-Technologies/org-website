/**
 * The signed-in user's open admin sessions, with buttons to end one or all of the others.
 * A session the user does not recognise is a sign that the password is known to someone else.
 */
import { useCallback, useEffect, useState } from "react";

/** Short readable device name from a user agent, e.g. "Chrome on Windows". */
export function describeDevice(userAgent = "") {
  const ua = String(userAgent);
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "unknown device";
  return `${browser} on ${os}`;
}

const when = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function ActiveSessions() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    fetch("/api/admin/sessions")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error())))
      .then((data) => setItems(data.items ?? []))
      .catch(() => setError("Could not load your sessions."));
  }, []);
  useEffect(load, [load]);

  async function end(body) {
    setError("");
    const res = await fetch("/api/admin/sessions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) setError((await res.json().catch(() => ({}))).error || "Could not end the session.");
    load();
  }

  const others = (items ?? []).filter((item) => !item.current);
  return (
    <div className="ojt-cms-sessions">
      <h3 className="ojt-cms-h3">Where you are signed in</h3>
      <p className="ojt-cms-muted">
        Sessions end when the browser closes, after 30 minutes without activity, or 8 hours after signing in.
      </p>
      {error && <p className="ojt-form-error" role="alert">{error}</p>}
      {items === null ? (
        <p className="ojt-cms-muted">Loading…</p>
      ) : (
        <ul className="ojt-cms-sessions__list">
          {items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{describeDevice(item.user_agent)}</strong>
                {item.current && <span className="ojt-cms-badge">This device</span>}
                <span className="ojt-cms-muted">Signed in {when(item.created_at)} · last active {when(item.last_seen_at)}</span>
              </div>
              {!item.current && (
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => end({ id: item.id })}>
                  Sign out
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => end({ others: true })}>
          Sign out all other sessions
        </button>
      )}
    </div>
  );
}
