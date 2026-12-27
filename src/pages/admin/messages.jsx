/**
 * Contact enquiries: read an enquiry, see the email conversation and reply from the dashboard.
 * Replies go out in the company email template, signed by the sender, with the enquiry's reference
 * in the subject; the client's answers come back to the team inbox.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminModal from "@/components/admin/AdminModal";
import { hasAnyPermission } from "@/lib/rbac";
import { requireAdminPage } from "@/lib/supabase/auth";
import { isStaffStarted } from "@/lib/enquiries";

const STATUSES = ["new", "reviewed", "replied", "archived"];
const FILTERS = ["all", ...STATUSES];
const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "");

function Conversation({ id, canReply, canEdit, canDelete, focusReply, onChanged, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const replyRef = useRef(null);
  const loaded = Boolean(data);

  /** Brings the email form into view and puts the cursor in the message box. */
  const goToReply = useCallback(() => {
    const box = replyRef.current;
    if (!box) return;
    box.closest("form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    box.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (loaded && focusReply) goToReply();
  }, [loaded, focusReply, goToReply]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/messages?id=${encodeURIComponent(id)}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setError(json.error || "Could not load the enquiry.");
    setData(json);
    setSubject((prev) => prev || `Re: ${json.message.subject || "your enquiry"}${json.message.reference ? ` [${json.message.reference}]` : ""}`);
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  async function send(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, subject, body }),
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setSending(false);
    if (!res || !res.ok) {
      setError(json.error || "The reply could not be sent. Please try again.");
      if (json.reply) load();
      return;
    }
    setBody("");
    setNotice(json.emailStatus === "retrying" ? "Reply saved; the email will be retried shortly." : "Reply sent.");
    await load();
    onChanged();
  }

  async function setStatus(status) {
    const res = await fetch("/api/admin/messages", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setData((prev) => ({ ...prev, message: { ...prev.message, status } }));
      onChanged();
    } else setError((await res.json().catch(() => ({}))).error || "Could not change the status.");
  }

  async function remove() {
    if (!window.confirm("Delete this enquiry and its replies? This cannot be undone.")) return;
    const res = await fetch("/api/admin/messages", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (res.ok) {
      onChanged();
      onClose();
    } else setError((await res.json().catch(() => ({}))).error || "Could not delete.");
  }

  const m = data?.message;
  return (
    <AdminModal
      size="lg"
      title={m ? m.subject || "Enquiry" : "Loading…"}
      subtitle={m ? `${m.reference ?? ""}${m.reference ? " · " : ""}${m.name} <${m.email}> · ${when(m.created_at)}` : null}
      onClose={onClose}
    >
      <div aria-live="polite">
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {notice && <p className="ojt-cms-success" role="status">{notice}</p>}
      </div>
      {m && (
        <div className="ojt-thread">
          <div className="ojt-thread__toolbar">
            {canEdit && (
              <label className="ojt-thread__status">
                <span>Status</span>
                <select value={m.status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            )}
            {canReply && <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={goToReply}>Write email</button>}
            {canReply && (
              <a
                className="ojt-cms-btn ojt-cms-btn--secondary"
                href={`/admin/bookings?${new URLSearchParams({ book: "1", name: m.name ?? "", email: m.email ?? "", ref: m.reference ?? "", message: m.id })}`}
              >
                Book a call
              </a>
            )}
            <a className="ojt-cms-btn ojt-cms-btn--secondary" href={`mailto:${m.email}?subject=${encodeURIComponent(subject)}`}>Open in mail app</a>
            {canDelete && <button type="button" className="ojt-cms-btn ojt-cms-btn--danger" onClick={remove}>Delete</button>}
          </div>

          <ol className="ojt-thread__list">
            {isStaffStarted(m) ? (
              <li className="ojt-thread__note">Conversation started by our team · {when(m.created_at)}</li>
            ) : (
              <li className="ojt-thread__item ojt-thread__item--in">
                <div className="ojt-thread__meta"><strong>{m.name}</strong> wrote · {when(m.created_at)}</div>
                <p>{m.message}</p>
              </li>
            )}
            {data.replies.map((r) => (
              <li key={r.id} className="ojt-thread__item ojt-thread__item--out">
                <div className="ojt-thread__meta">
                  <strong>{r.sender_name || r.sender_email}</strong> replied · {when(r.created_at)}
                  <span className={`ojt-status-pill ojt-status-pill--${r.email_status}`}>{r.email_status === "accepted" ? "sent" : r.email_status}</span>
                </div>
                <p>{r.body}</p>
              </li>
            ))}
          </ol>

          {canReply ? (
            <form className="ojt-thread__reply" onSubmit={send}>
              <h3 className="ojt-cms-h3">Email {m.name}</h3>
              <div className="ojt-field">
                <label htmlFor="reply-subject" className="ojt-field__label">Subject</label>
                <input id="reply-subject" name="subject" autoComplete="off" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} />
                <p className="ojt-cms-help">The reference {m.reference} always stays in the subject so replies stay in one thread.</p>
              </div>
              <div className="ojt-field">
                <label htmlFor="reply-body" className="ojt-field__label">Message</label>
                <textarea ref={replyRef} id="reply-body" name="body" rows={7} value={body} maxLength={10000} required onChange={(e) => setBody(e.target.value)} placeholder={`Hi ${m.name?.split(" ")[0] || "there"}, thank you for reaching out…`} />
                <p className="ojt-cms-help">Sent from our company template with your name as the signature, our logo, contact details and social links. The client&apos;s reply comes back to the team inbox.</p>
              </div>
              <div className="ojt-cms-modal__actions">
                <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={onClose}>Close</button>
                <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary" disabled={sending || body.trim().length < 2}>
                  {sending ? "Sending…" : "Send email"}
                </button>
              </div>
            </form>
          ) : (
            <p className="ojt-cms-muted">You can read enquiries but not reply. Ask an administrator for the reply permission.</p>
          )}
        </div>
      )}
    </AdminModal>
  );
}

/** "New email": write to any client; the conversation is kept here with its own reference. */
function ComposeEmail({ initial = {}, onSent, onClose }) {
  const [form, setForm] = useState({ name: initial.name ?? "", email: initial.email ?? "", subject: initial.subject ?? "", body: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    const res = await fetch("/api/admin/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ compose: true, ...form }),
      signal: AbortSignal.timeout(30_000),
    }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    setSending(false);
    if (!res?.ok) {
      if (json?.id) return onSent(json.id, json.error);
      return setError(json?.error || "Could not send the email. Check your connection and try again.");
    }
    onSent(json.id, "");
  }

  return (
    <AdminModal size="lg" title="New email" subtitle="Write to a client or prospect. They get a reference, and their reply comes back to the team inbox." onClose={onClose}>
      <form className="ojt-thread__reply" onSubmit={submit}>
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        <div className="ojt-cms-grid-2">
          <div className="ojt-field">
            <label htmlFor="compose-name" className="ojt-field__label">Name</label>
            <input id="compose-name" name="name" autoComplete="off" required maxLength={120} value={form.name} onChange={set("name")} placeholder="Ama Mensah" />
          </div>
          <div className="ojt-field">
            <label htmlFor="compose-email" className="ojt-field__label">Email</label>
            <input id="compose-email" name="email" type="email" autoComplete="off" spellCheck={false} required maxLength={254} value={form.email} onChange={set("email")} placeholder="ama@company.com" />
          </div>
        </div>
        <div className="ojt-field">
          <label htmlFor="compose-subject" className="ojt-field__label">Subject</label>
          <input id="compose-subject" name="subject" autoComplete="off" required maxLength={160} value={form.subject} onChange={set("subject")} placeholder="Following up on our conversation" />
          <p className="ojt-cms-help">A reference such as MSG-20261227-A1B2C3 is added so replies stay in one thread.</p>
        </div>
        <div className="ojt-field">
          <label htmlFor="compose-body" className="ojt-field__label">Message</label>
          <textarea id="compose-body" name="body" rows={8} required maxLength={10000} value={form.body} onChange={set("body")} placeholder="Hi Ama, …" />
          <p className="ojt-cms-help">Sent in our company template, signed with your name, with a &ldquo;Book a call&rdquo; button.</p>
        </div>
        <div className="ojt-cms-modal__actions">
          <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary" disabled={sending}>{sending ? "Sending…" : "Send email"}</button>
        </div>
      </form>
    </AdminModal>
  );
}

export default function AdminMessages({ role, permissions }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null); // { id, focusReply }
  const [composing, setComposing] = useState(null); // initial values, or null when closed
  const router = useRouter();
  // Opened from elsewhere (e.g. a call booking): /admin/messages?compose=1&name=&email=&subject=
  useEffect(() => {
    if (!router.isReady || router.query.compose !== "1") return;
    const q = (k) => (typeof router.query[k] === "string" ? router.query[k].slice(0, 200) : "");
    setComposing({ name: q("name"), email: q("email"), subject: q("subject") });
    router.replace("/admin/messages", undefined, { shallow: true });
  }, [router]);
  const [notice, setNotice] = useState("");
  const canReply = hasAnyPermission(permissions, ["contacts.reply", "contacts.edit"]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/messages");
    const json = await res.json().catch(() => []);
    if (!res.ok) return setError(json.error || "Could not load enquiries.");
    setItems(Array.isArray(json) ? json : []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter(
      (m) => (filter === "all" || m.status === filter) && (!q || [m.reference, m.name, m.email, m.subject].some((v) => String(v ?? "").toLowerCase().includes(q))),
    );
  }, [items, filter, query]);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f, (items ?? []).filter((m) => f === "all" || m.status === f).length])), [items]);

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Contact enquiries</h1>
          {canReply && (
            <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={() => setComposing({})}>
              + New email
            </button>
          )}
        </div>
        <p className="ojt-cms-intro">Messages from the contact form, plus conversations you start with New email. Use Email to reply in our company template (same reference), or Open to read the conversation and change its status.</p>
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {notice && <p className="ojt-cms-success" role="status">{notice}</p>}

        <div className="ojt-cms-toolbar">
          <div className="ojt-cms-tabs" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} className={`ojt-cms-tab${filter === f ? " is-active" : ""}`} onClick={() => setFilter(f)}>
                {f} <span>{counts[f] ?? 0}</span>
              </button>
            ))}
          </div>
          <input type="search" name="q" autoComplete="off" spellCheck={false} className="ojt-cms-search" placeholder="Search name, email, ref…" aria-label="Search enquiries" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        {items === null ? (
          <p className="ojt-cms-muted">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="ojt-empty">No enquiries {filter === "all" ? "yet" : `with status “${filter}”`}.</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr><th>Ref</th><th>From</th><th>Subject</th><th>Received</th><th>Status</th><th><span className="ojt-visually-hidden">Actions</span></th></tr>
              </thead>
              <tbody>
                {shown.map((m) => (
                  <tr key={m.id} className={m.status === "new" ? "is-unread" : ""}>
                    <td><code>{m.reference ?? "—"}</code></td>
                    <td><strong>{m.name}</strong><br /><span className="ojt-cms-muted">{m.email}</span></td>
                    <td>{m.subject}</td>
                    <td>{when(m.created_at)}</td>
                    <td><span className={`ojt-status-pill ojt-status-pill--${m.status}`}>{m.status}</span></td>
                    <td>
                      <div className="ojt-cms-row-actions">
                        {canReply && (
                          <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" aria-label={`Email ${m.name}`} onClick={() => setOpen({ id: m.id, focusReply: true })}>Email</button>
                        )}
                        <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" aria-label={`Open enquiry from ${m.name}`} onClick={() => setOpen({ id: m.id, focusReply: false })}>Open</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {composing && (
        <ComposeEmail
          initial={composing}
          onClose={() => setComposing(null)}
          onSent={(id, problem) => {
            setComposing(null);
            setNotice(problem || "Email sent. The conversation is in the list below.");
            load();
            if (problem) setOpen({ id, focusReply: false });
          }}
        />
      )}
      {open && (
        <Conversation
          key={open.id}
          id={open.id}
          focusReply={open.focusReply}
          canReply={canReply}
          canEdit={hasAnyPermission(permissions, ["contacts.review", "contacts.edit"])}
          canDelete={hasAnyPermission(permissions, ["contacts.delete"])}
          onChanged={load}
          onClose={() => setOpen(null)}
        />
      )}
    </AdminLayout>
  );
}

AdminMessages.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, ["contacts.view", "messages.view"]);
}
