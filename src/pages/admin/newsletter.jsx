/**
 * Admin > Newsletter & alerts: subscriber numbers, send a newsletter or a job / news alert to a
 * topic, campaign history, and the subscriber list (search, export, delete on request).
 * Sending runs in batches of 20 so it never hits the serverless time limit; progress is shown live.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { hasAnyPermission } from "@/lib/rbac";
import { requireAdminPage } from "@/lib/supabase/auth";
import { NEWSLETTER_TOPICS, cleanCampaign } from "@/lib/newsletterShared";

const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");
const EMPTY = { subject: "", body: "", topic: "all", actionLabel: "", actionUrl: "" };

export default function AdminNewsletter({ role, permissions, starters }) {
  const canSend = hasAnyPermission(permissions, ["newsletter.send"]);
  const canDelete = hasAnyPermission(permissions, ["newsletter.delete"]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState(EMPTY);
  const [progress, setProgress] = useState(null); // { sent, failed, total, done }
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("active");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/newsletter");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setError(json.error || "Could not load the newsletter.");
    setData(json);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }));
  const audience = data ? (draft.topic === "all" ? data.counts.active : data.counts.topics[draft.topic] ?? 0) : 0;
  const valid = !cleanCampaign(draft).error;

  async function post(body) {
    const res = await fetch("/api/admin/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) throw new Error(json.error || "The request failed. Please try again.");
    return json;
  }

  async function sendTest() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const json = await post({ action: "test", ...draft });
      setNotice(`Test sent to ${json.to}. Check how it looks before sending to everyone.`);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  async function sendAll() {
    if (!window.confirm(`Send “${draft.subject}” to ${audience} subscriber${audience === 1 ? "" : "s"}? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let json = await post({ action: "send", ...draft });
      setProgress(json);
      // Keep sending batches until the campaign reports done.
      for (let guard = 0; !json.done && guard < 1000; guard++) {
        json = await post({ action: "send", campaignId: json.campaignId });
        setProgress(json);
      }
      setNotice(`Sent to ${json.sent} subscriber${json.sent === 1 ? "" : "s"}${json.failed ? `; ${json.failed} failed (see Email logs)` : ""}.`);
      setDraft(EMPTY);
      load();
    } catch (e) {
      setError(`${e.message} You can send again: subscribers who already got it are skipped.`);
    }
    setBusy(false);
  }

  async function remove(sub) {
    if (!window.confirm(`Delete ${sub.email} permanently? Use this for erasure requests; to stop emails, they can unsubscribe.`)) return;
    const res = await fetch("/api/admin/newsletter", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sub.id }) });
    if (res.ok) load();
    else setError((await res.json().catch(() => ({}))).error || "Could not delete.");
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.subscribers ?? []).filter((s) => (status === "all" || s.status === status) && (!q || `${s.email} ${s.name ?? ""}`.toLowerCase().includes(q)));
  }, [data, query, status]);

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Newsletter &amp; alerts</h1>
          {/* A file download from the API, not a page: a plain link is correct here. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="ojt-cms-btn ojt-cms-btn--secondary" href="/api/admin/newsletter?export=csv" download>Export subscribers (CSV)</a>
        </div>
        <p className="ojt-cms-intro">
          People sign up through the website pop-up, the footer or /newsletter and confirm by email (double opt-in). Every email has a one-click unsubscribe link.
        </p>
        <div aria-live="polite">
          {error && <p className="ojt-form-error" role="alert">{error}</p>}
          {notice && <p className="ojt-cms-success" role="status">{notice}</p>}
        </div>

        {data && (
          <ul className="ojt-nl-stats" aria-label="Subscribers">
            <li><strong>{data.counts.active}</strong><span>Active</span></li>
            {NEWSLETTER_TOPICS.map((t) => <li key={t.key}><strong>{data.counts.topics[t.key]}</strong><span>{t.label}</span></li>)}
            <li><strong>{data.counts.pending}</strong><span>Awaiting confirmation</span></li>
            <li><strong>{data.counts.unsubscribed}</strong><span>Unsubscribed</span></li>
          </ul>
        )}

        <div className="ojt-cms-grid-2">
          {canSend && (
            <form className="ojt-cms-panel" onSubmit={(e) => e.preventDefault()}>
              <h2 className="ojt-cms-h2">Send a newsletter or alert</h2>
              {starters?.length > 0 && (
                <div className="ojt-cms-actions" aria-label="Start from">
                  <span className="ojt-cms-help">Start from:</span>
                  {starters.map((s) => (
                    <button key={s.label} type="button" className="ojt-cms-btn ojt-cms-btn--secondary ojt-cms-btn--sm" onClick={() => setDraft({ ...EMPTY, ...s.draft })}>
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="ojt-field">
                <label htmlFor="nl-topic" className="ojt-field__label">Send to</label>
                <select id="nl-topic" value={draft.topic} onChange={set("topic")}>
                  <option value="all">All active subscribers ({data?.counts.active ?? 0})</option>
                  {NEWSLETTER_TOPICS.map((t) => <option key={t.key} value={t.key}>{t.label} ({data?.counts.topics[t.key] ?? 0})</option>)}
                </select>
              </div>
              <div className="ojt-field">
                <label htmlFor="nl-subject" className="ojt-field__label">Subject *</label>
                <input id="nl-subject" maxLength={200} value={draft.subject} onChange={set("subject")} autoComplete="off" />
              </div>
              <div className="ojt-field">
                <label htmlFor="nl-body" className="ojt-field__label">Message *</label>
                <textarea id="nl-body" rows={8} maxLength={20000} value={draft.body} onChange={set("body")} />
                <p className="ojt-cms-help">Starts with “Hi &lt;first name&gt;,”. Sent in the company template with logo, social links and an unsubscribe link.</p>
              </div>
              <div className="ojt-cms-grid-2">
                <div className="ojt-field">
                  <label htmlFor="nl-label" className="ojt-field__label">Button label</label>
                  <input id="nl-label" maxLength={60} value={draft.actionLabel} onChange={set("actionLabel")} placeholder="e.g. View the role" />
                </div>
                <div className="ojt-field">
                  <label htmlFor="nl-url" className="ojt-field__label">Button link</label>
                  <input id="nl-url" type="url" value={draft.actionUrl} onChange={set("actionUrl")} placeholder="https://…" spellCheck={false} />
                </div>
              </div>
              {progress && !progress.done && (
                <p className="ojt-cms-muted" role="status">Sending… {progress.sent} of {progress.total}</p>
              )}
              <div className="ojt-cms-actions">
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" disabled={!valid || busy} onClick={sendTest}>Send test to me</button>
                <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" disabled={!valid || busy || audience === 0} onClick={sendAll}>
                  {busy ? "Working…" : `Send to ${audience} subscriber${audience === 1 ? "" : "s"}`}
                </button>
              </div>
            </form>
          )}

          <section className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Sent campaigns</h2>
            {!data ? (
              <p className="ojt-cms-muted">Loading…</p>
            ) : data.campaigns.length === 0 ? (
              <p className="ojt-cms-muted">Nothing sent yet.</p>
            ) : (
              <ul className="ojt-nl-campaigns">
                {data.campaigns.map((c) => (
                  <li key={c.id}>
                    <strong>{c.subject}</strong>
                    <span className="ojt-cms-muted">
                      {when(c.created_at)} · {c.topic === "all" ? "everyone" : c.topic} · {c.sent_count} sent{c.failed_count ? `, ${c.failed_count} failed` : ""} · {c.status} · {c.sent_by_name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="ojt-cms-panel ojt-cms-panel--spaced">
          <h2 className="ojt-cms-h2">Subscribers</h2>
          <div className="ojt-cms-toolbar">
            <div className="ojt-cms-tabs" role="group" aria-label="Filter by status">
              {["active", "pending", "unsubscribed", "all"].map((s) => (
                <button key={s} type="button" aria-pressed={status === s} className={`ojt-cms-tab${status === s ? " is-active" : ""}`} onClick={() => setStatus(s)}>{s}</button>
              ))}
            </div>
            <input type="search" className="ojt-cms-search" placeholder="Search email or name…" aria-label="Search subscribers" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" spellCheck={false} />
          </div>
          {!data ? (
            <p className="ojt-cms-muted">Loading…</p>
          ) : shown.length === 0 ? (
            <p className="ojt-empty">No subscribers here yet.</p>
          ) : (
            <div className="ojt-cms-table-wrap">
              <table className="ojt-cms-table">
                <thead>
                  <tr><th>Email</th><th>Topics</th><th>Status</th><th>Signed up</th><th>Source</th>{canDelete && <th><span className="ojt-visually-hidden">Actions</span></th>}</tr>
                </thead>
                <tbody>
                  {shown.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.email}</strong>{s.name && <><br /><span className="ojt-cms-muted">{s.name}</span></>}</td>
                      <td>{(s.topics ?? []).join(", ")}</td>
                      <td><span className={`ojt-status-pill ojt-status-pill--${s.status}`}>{s.status}</span></td>
                      <td>{when(s.created_at)}</td>
                      <td>{s.source ?? "—"}</td>
                      {canDelete && <td><button type="button" className="ojt-cms-btn ojt-cms-btn--secondary ojt-cms-btn--sm" onClick={() => remove(s)}>Delete</button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

AdminNewsletter.layout = "none";

export async function getServerSideProps({ req, res }) {
  const result = await requireAdminPage(req, res, "newsletter.view");
  if (!result.props) return result;
  // Quick starts: the newest real job and article become a ready-made alert.
  const { getPosts, getRoles, getSite } = await import("@/lib/content");
  const [roles, posts, site] = await Promise.all([getRoles().catch(() => []), getPosts().catch(() => []), getSite().catch(() => null)]);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || site?.url || "https://www.okyerejayconsult.tech").replace(/\/+$/, "");
  const starters = [];
  const role = roles.find((r) => !r.sample);
  if (role) starters.push({ label: `Job alert: ${role.title}`, draft: { topic: "jobs", subject: `We're hiring: ${role.title}`, body: `We have a new opening for a ${role.title} (${role.type}, ${role.location}).\n\n${role.summary}\n\nIf it sounds like you, or someone you know, we'd love to hear from you.`, actionLabel: "View the role", actionUrl: `${base}/careers/${role.slug}` } });
  const post = posts.find((p) => !p.sample);
  if (post) starters.push({ label: `Article: ${post.title}`, draft: { topic: "insights", subject: post.title, body: `${post.excerpt ?? post.summary ?? ""}\n\nRead the full article on our website.`, actionLabel: "Read the article", actionUrl: `${base}/blog/${post.slug}` } });
  return { ...result, props: { ...result.props, starters } };
}
