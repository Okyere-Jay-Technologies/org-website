/**
 * Admin > Call bookings: calls booked through Cal.com (filled by /api/webhooks/cal), plus
 * "Book a call with a client": email the client a pre-filled booking link, or open Cal.com to book
 * the time for them. Opened with ?book=1&name=&email=&ref=&message= from an enquiry.
 * Each call has Manage: change the time or cancel (through the Cal.com API, which emails the guest),
 * join the video call, email the guest or book a follow-up.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import AdminModal from "@/components/admin/AdminModal";
import { requireAdminPage } from "@/lib/supabase/auth";
import { hasAnyPermission } from "@/lib/rbac";
import { calBookingUrl, cleanCallInvite } from "@/lib/calBooking";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

const dayLabel = (day) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
const timeLabel = (iso) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" }).format(new Date(iso));

function BookCallDialog({ calLink, calApi, initial, onClose, onBooked }) {
  const [form, setForm] = useState({ name: initial.name ?? "", email: initial.email ?? "", note: "", reference: initial.reference ?? "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [slots, setSlots] = useState(null); // { day: [iso] } once loaded
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const [booking, setBooking] = useState(false);
  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  useEffect(() => {
    if (!calApi || !calLink) return;
    fetch("/api/admin/bookings?slots=1", { signal: AbortSignal.timeout(20_000) })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Could not load free times.");
        setSlots(json.slots ?? {});
        const first = Object.keys(json.slots ?? {})[0] ?? "";
        setDay(first);
      })
      .catch((e) => {
        setSlots({});
        setError(e.message || "Could not load free times.");
      });
  }, [calApi, calLink]);

  async function bookNow() {
    setBooking(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, start: slot, messageId: initial.messageId }),
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setBooking(false);
    if (!res || !res.ok) return setError(json.error || "The call could not be booked. Please try again.");
    setNotice(`Booked: ${json.when} (GMT). Cal.com has emailed ${form.email} the calendar invite and video link.`);
    setSlots((prev) => ({ ...prev, [day]: (prev?.[day] ?? []).filter((s) => s !== slot) }));
    setSlot("");
    onBooked?.();
  }
  const valid = !cleanCallInvite(form).error;
  const bookUrl = valid ? calBookingUrl(calLink, { name: form.name, email: form.email, notes: form.reference ? `Ref ${form.reference}` : "" }) : "";

  async function send(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, messageId: initial.messageId }),
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setSending(false);
    if (!res || !res.ok) return setError(json.error || "The invitation could not be sent. Please try again.");
    setNotice(`Invitation sent to ${form.email}. Their booking will appear here as soon as they pick a time.`);
  }

  return (
    <AdminModal size="lg" title="Book a call with a client" subtitle="Email them a booking link, or pick the time yourself on Cal.com." onClose={onClose}>
      <div aria-live="polite">
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {notice && <p className="ojt-cms-success" role="status">{notice}</p>}
      </div>
      {!calLink ? (
        <p className="ojt-cms-muted">Online booking is switched off. Turn it on under Company profile &gt; Online booking (Cal.com).</p>
      ) : (
        <form className="ojt-cms-stack" onSubmit={send}>
          <div className="ojt-field">
            <label htmlFor="call-name" className="ojt-field__label">Client name *</label>
            <input id="call-name" name="name" autoComplete="off" required maxLength={120} value={form.name} onChange={set("name")} />
          </div>
          <div className="ojt-field">
            <label htmlFor="call-email" className="ojt-field__label">Client email *</label>
            <input id="call-email" name="email" type="email" autoComplete="off" spellCheck={false} required maxLength={200} value={form.email} onChange={set("email")} />
          </div>
          {form.reference && <p className="ojt-cms-help">Linked to enquiry <code>{form.reference}</code>: the invitation is added to that conversation.</p>}
          <div className="ojt-field">
            <label htmlFor="call-note" className="ojt-field__label">Personal note (optional)</label>
            <textarea id="call-note" name="note" rows={4} maxLength={1000} value={form.note} onChange={set("note")} placeholder="e.g. Looking forward to discussing your website project." />
            <p className="ojt-cms-help">The email uses our company template with your signature. The booking link already has the client&apos;s name and email filled in.</p>
          </div>
          {calApi && (
            <fieldset className="ojt-cms-fieldset">
              <legend className="ojt-cms-h3">Book a time now</legend>
              {slots === null ? (
                <p className="ojt-cms-muted">Loading free times…</p>
              ) : Object.keys(slots).length === 0 ? (
                <p className="ojt-cms-muted">No free times in the next 14 days. Email the booking link instead.</p>
              ) : (
                <div className="ojt-cms-grid-2">
                  <div className="ojt-field">
                    <label htmlFor="call-day" className="ojt-field__label">Day</label>
                    <select id="call-day" value={day} onChange={(e) => { setDay(e.target.value); setSlot(""); }}>
                      {Object.keys(slots).map((d) => <option key={d} value={d}>{dayLabel(d)} ({slots[d].length} free)</option>)}
                    </select>
                  </div>
                  <div className="ojt-field">
                    <label htmlFor="call-time" className="ojt-field__label">Time (GMT)</label>
                    <select id="call-time" value={slot} onChange={(e) => setSlot(e.target.value)}>
                      <option value="">Choose a time</option>
                      {(slots[day] ?? []).map((iso) => <option key={iso} value={iso}>{timeLabel(iso)}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="ojt-cms-actions">
                <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" disabled={!valid || !slot || booking} onClick={bookNow}>
                  {booking ? "Booking…" : "Book this time"}
                </button>
                <span className="ojt-cms-help">Cal.com sends the client the calendar invite and video link.</span>
              </div>
            </fieldset>
          )}
          <p className="ojt-cms-h3">{calApi ? "Or let the client choose" : "Invite the client"}</p>
          <div className="ojt-cms-actions">
            <button type="submit" className={`ojt-cms-btn ${calApi ? "ojt-cms-btn--secondary" : "ojt-cms-btn--primary"}`} disabled={!valid || sending}>{sending ? "Sending…" : "Email booking link"}</button>
            <a
              className={`ojt-cms-btn ojt-cms-btn--secondary${bookUrl ? "" : " is-disabled"}`}
              href={bookUrl || undefined}
              aria-disabled={!bookUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => !bookUrl && e.preventDefault()}
            >
              Book it myself on Cal.com ↗
            </a>
            <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={onClose}>Close</button>
          </div>
        </form>
      )}
    </AdminModal>
  );
}

const when = (iso) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" }).format(new Date(iso))
    : "—";

const isLink = (value) => /^https:\/\/[^\s]+$/.test(String(value ?? ""));
const VIDEO_APPS = { "google:meet": "Google Meet", "daily": "Cal Video", "zoom": "Zoom", "office365_video": "Microsoft Teams", "msteams": "Microsoft Teams" };
/** "integrations:google:meet" -> "Google Meet" */
function placeLabel(location) {
  const value = String(location ?? "");
  if (!value) return "Video call";
  const app = value.match(/^integrations:(.+)$/)?.[1];
  return app ? VIDEO_APPS[app] ?? "Video call" : value;
}

/** Manage one call: change its time, cancel it (Cal.com emails the guest), join, email or book a follow-up. */
function ManageCallDialog({ call, calApi, canChange, onClose, onChanged, onFollowUp }) {
  const [mode, setMode] = useState(null); // "move" | "cancel" | null
  const [slots, setSlots] = useState(null);
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isUpcoming = call.status === "confirmed" && new Date(call.end_time ?? call.start_time).getTime() > Date.now();
  const [meetingUrl, setMeetingUrl] = useState(isLink(call.location) ? call.location : "");
  useEffect(() => {
    if (meetingUrl || !isUpcoming || !calApi) return;
    fetch(`/api/admin/bookings?meeting=${encodeURIComponent(call.id)}`, { signal: AbortSignal.timeout(15_000) })
      .then((res) => (res.ok ? res.json() : {}))
      .then((json) => isLink(json?.meetingUrl) && setMeetingUrl(json.meetingUrl))
      .catch(() => null);
  }, [call.id, calApi, isUpcoming, meetingUrl]);
  const firstName = (call.attendee_name ?? "").split(" ")[0] || "there";

  useEffect(() => {
    if (mode !== "move" || slots) return;
    fetch("/api/admin/bookings?slots=1", { signal: AbortSignal.timeout(20_000) })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Could not load free times.");
        setSlots(json.slots ?? {});
        setDay(Object.keys(json.slots ?? {})[0] ?? "");
      })
      .catch((e) => {
        setSlots({});
        setError(e.message || "Could not load free times.");
      });
  }, [mode, slots]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: call.id, action: mode === "move" ? "reschedule" : "cancel", start: mode === "move" ? slot : undefined, reason }),
      signal: AbortSignal.timeout(45_000),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(json.error || "Cal.com did not respond. Please try again.");
    setNotice(mode === "move" ? `Moved to ${json.when} (GMT). Cal.com has emailed ${call.attendee_email} the new time.` : `Cancelled. Cal.com has told ${call.attendee_email}.`);
    setMode(null);
    onChanged();
  }

  const composeHref = `/admin/messages?${new URLSearchParams({ compose: "1", name: call.attendee_name ?? "", email: call.attendee_email ?? "", subject: `Our call on ${when(call.start_time)}` })}`;

  return (
    <AdminModal size="lg" title={`Call with ${call.attendee_name ?? "guest"}`} subtitle={`${when(call.start_time)} (GMT) · ${call.title ?? "Call"}`} onClose={onClose}>
      <div aria-live="polite">
        {error && <p className="ojt-form-error" role="alert">{error}</p>}
        {notice && <p className="ojt-cms-success" role="status">{notice}</p>}
      </div>
      <dl className="ojt-call-details">
        <div><dt>Status</dt><dd><span className={`ojt-cms-status ojt-cms-status--${call.status}`}>{call.status}</span></dd></div>
        <div><dt>Guest</dt><dd>{call.attendee_name ?? "—"}{call.attendee_email && <> · <a href={`mailto:${call.attendee_email}`}>{call.attendee_email}</a></>}</dd></div>
        {call.attendee_timezone && <div><dt>Guest time zone</dt><dd>{call.attendee_timezone}</dd></div>}
        <div><dt>Where</dt><dd>{meetingUrl ? <a href={meetingUrl} target="_blank" rel="noopener noreferrer">{placeLabel(call.location)} ↗</a> : `${placeLabel(call.location)} (link in the calendar invite)`}</dd></div>
        {call.notes && <div><dt>Notes</dt><dd>{call.notes}</dd></div>}
      </dl>

      <div className="ojt-call-actions">
        {meetingUrl && isUpcoming && <a className="ojt-cms-btn ojt-cms-btn--primary" href={meetingUrl} target="_blank" rel="noopener noreferrer">Join call ↗</a>}
        {call.attendee_email && <a className="ojt-cms-btn ojt-cms-btn--secondary" href={composeHref}>Email {firstName}</a>}
        {canChange && <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => onFollowUp(call)}>Book a follow-up</button>}
        {canChange && isUpcoming && calApi && (
          <>
            <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" aria-pressed={mode === "move"} onClick={() => setMode(mode === "move" ? null : "move")}>Change time</button>
            <button type="button" className="ojt-cms-btn ojt-cms-btn--danger" aria-pressed={mode === "cancel"} onClick={() => setMode(mode === "cancel" ? null : "cancel")}>Cancel call</button>
          </>
        )}
      </div>
      {canChange && isUpcoming && !calApi && <p className="ojt-cms-help">Changing or cancelling from here needs the Cal.com API key. You can still do it in Cal.com.</p>}

      {mode && (
        <form className="ojt-cms-fieldset ojt-call-form" onSubmit={submit}>
          {mode === "move" ? (
            <>
              <h3 className="ojt-cms-h3">Move to a new time</h3>
              {slots === null ? (
                <p className="ojt-cms-muted">Loading free times…</p>
              ) : Object.keys(slots).length === 0 ? (
                <p className="ojt-cms-muted">No free times in the next two weeks.</p>
              ) : (
                <div className="ojt-cms-grid-2">
                  <div className="ojt-field">
                    <label htmlFor="move-day" className="ojt-field__label">Day</label>
                    <select id="move-day" className="ojt-cms-select" value={day} onChange={(e) => { setDay(e.target.value); setSlot(""); }}>
                      {Object.keys(slots).map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                    </select>
                  </div>
                  <div className="ojt-field">
                    <label htmlFor="move-time" className="ojt-field__label">Time (GMT)</label>
                    <select id="move-time" className="ojt-cms-select" value={slot} onChange={(e) => setSlot(e.target.value)} required>
                      <option value="">Choose a time</option>
                      {(slots[day] ?? []).map((iso) => <option key={iso} value={iso}>{timeLabel(iso)}</option>)}
                    </select>
                  </div>
                </div>
              )}
            </>
          ) : (
            <h3 className="ojt-cms-h3">Cancel this call?</h3>
          )}
          <div className="ojt-field">
            <label htmlFor="change-reason" className="ojt-field__label">{mode === "move" ? "Reason (optional, shown to the guest)" : "Reason (shown to the guest)"}</label>
            <input id="change-reason" autoComplete="off" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={mode === "move" ? "Something came up on our side" : "We need to reschedule; we'll be in touch"} />
          </div>
          <div className="ojt-cms-modal__actions">
            <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={() => setMode(null)}>Back</button>
            <button type="submit" className={`ojt-cms-btn ${mode === "cancel" ? "ojt-cms-btn--danger" : "ojt-cms-btn--primary"}`} disabled={busy || (mode === "move" && !slot)}>
              {busy ? "Working…" : mode === "move" ? "Move call" : "Cancel call"}
            </button>
          </div>
        </form>
      )}
    </AdminModal>
  );
}

export default function AdminBookings({ role, permissions = [], calLink = "", calApi = false }) {
  const router = useRouter();
  const canInvite = hasAnyPermission(permissions, ["contacts.reply", "contacts.edit"]);
  const [booking, setBooking] = useState(null); // initial values for the dialog, or null when closed
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState("upcoming");
  const [managing, setManaging] = useState(null);

  // Opened from an enquiry: /admin/bookings?book=1&name=&email=&ref=&message=
  useEffect(() => {
    if (!router.isReady || router.query.book !== "1" || !canInvite) return;
    const q = (k) => (typeof router.query[k] === "string" ? router.query[k] : "");
    setBooking({ name: q("name"), email: q("email"), reference: q("ref"), messageId: q("message") || undefined });
    router.replace("/admin/bookings", undefined, { shallow: true });
  }, [router, canInvite]);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    fetch("/api/admin/bookings")
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (res.ok && Array.isArray(data)) {
          setRows(data);
          setManaging((m) => (m ? data.find((r) => r.id === m.id) ?? m : m));
        }
        else {
          setError(data?.error || "Could not load bookings.");
          setRows([]);
        }
      })
      .catch(() => {
        setError("Could not load bookings.");
        setRows([]);
      });
  }, [reload]);

  const now = Date.now();
  const visible = (rows ?? [])
    .filter((b) => (show === "upcoming" ? b.status !== "cancelled" && new Date(b.end_time ?? b.start_time).getTime() >= now : true))
    .sort((a, b) => (show === "upcoming" ? new Date(a.start_time) - new Date(b.start_time) : new Date(b.start_time) - new Date(a.start_time)));

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Call bookings</h1>
          {canInvite && (
            <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={() => setBooking({})}>
              Book a call with a client
            </button>
          )}
          <div className="ojt-cms-tabs" role="group" aria-label="Filter bookings">
            <button type="button" className={`ojt-cms-btn ${show === "upcoming" ? "ojt-cms-btn--primary" : "ojt-cms-btn--secondary"}`} aria-pressed={show === "upcoming"} onClick={() => setShow("upcoming")}>
              Upcoming
            </button>
            <button type="button" className={`ojt-cms-btn ${show === "all" ? "ojt-cms-btn--primary" : "ojt-cms-btn--secondary"}`} aria-pressed={show === "all"} onClick={() => setShow("all")}>
              All
            </button>
          </div>
        </div>
        <div className="ojt-cms-notice">
          <p>
            Bookings arrive from Cal.com through the webhook. Cal.com emails the guest and the organiser; the company inbox
            gets an alert for each booking, change or cancellation. Times are shown in Accra time (GMT).
          </p>
        </div>
        {error && (
          <p className="ojt-form-error" role="alert">
            {error}
          </p>
        )}
        {rows === null ? (
          <p>Loading…</p>
        ) : visible.length === 0 ? (
          <p className="ojt-empty">{show === "upcoming" ? "No upcoming calls." : "No bookings yet."}</p>
        ) : (
          <div className="ojt-cms-table-wrap">
            <table className="ojt-cms-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Guest</th>
                  <th>Event</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th><span className="ojt-visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((b) => (
                  <tr key={b.id ?? b.cal_uid}>
                    <td>{when(b.start_time)}</td>
                    <td>
                      {b.attendee_name ?? "—"}
                      {b.attendee_email && (
                        <>
                          <br />
                          <a href={`mailto:${b.attendee_email}`}>{b.attendee_email}</a>
                        </>
                      )}
                    </td>
                    <td>{b.title ?? "—"}</td>
                    <td>
                      <span className={`ojt-cms-status ojt-cms-status--${b.status}`}>{b.status}</span>
                    </td>
                    <td>{b.notes ?? ""}</td>
                    <td>
                      <div className="ojt-cms-row-actions">
                        {isLink(b.location) && b.status === "confirmed" && new Date(b.end_time ?? b.start_time).getTime() > now && (
                          <a className="ojt-cms-btn ojt-cms-btn--primary" href={b.location} target="_blank" rel="noopener noreferrer" aria-label={`Join call with ${b.attendee_name ?? "guest"}`}>Join</a>
                        )}
                        <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" aria-label={`Manage call with ${b.attendee_name ?? "guest"}`} onClick={() => setManaging(b)}>Manage</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {managing && (
        <ManageCallDialog
          key={managing.id}
          call={managing}
          calApi={calApi}
          canChange={canInvite}
          onClose={() => setManaging(null)}
          // Status changes at once; the moved booking arrives through the webhook a few seconds later.
          onChanged={() => {
            setReload((n) => n + 1);
            setTimeout(() => setReload((n) => n + 1), 6000);
          }}
          onFollowUp={(c) => {
            setManaging(null);
            setBooking({ name: c.attendee_name ?? "", email: c.attendee_email ?? "" });
          }}
        />
      )}
      {booking && (
        <BookCallDialog
          calLink={calLink}
          calApi={calApi}
          initial={booking}
          onClose={() => setBooking(null)}
          // The webhook records the booking a few seconds later; refresh the list then.
          onBooked={() => setTimeout(() => setReload((n) => n + 1), 5000)}
        />
      )}
    </AdminLayout>
  );
}

AdminBookings.layout = "none";

export async function getServerSideProps({ req, res }) {
  const result = await requireAdminPage(req, res, "contacts.view");
  if (!result.props) return result;
  const { getSite } = await import("@/lib/content");
  const booking = (await getSite().catch(() => null))?.booking ?? {};
  const { calApiEnabled } = await import("@/lib/calApi");
  const calLink = booking.enabled && calBookingUrl(booking.calLink) ? booking.calLink : "";
  return { ...result, props: { ...result.props, calLink, calApi: Boolean(calLink && calApiEnabled()) } };
}
