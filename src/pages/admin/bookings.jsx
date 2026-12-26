/** Admin > Call bookings: calls booked through Cal.com (filled by /api/webhooks/cal). */
import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useEffect, useState } from "react";

const when = (iso) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" }).format(new Date(iso))
    : "—";

export default function AdminBookings({ role, permissions = [] }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState("upcoming");

  useEffect(() => {
    fetch("/api/admin/bookings")
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (res.ok && Array.isArray(data)) setRows(data);
        else {
          setError(data?.error || "Could not load bookings.");
          setRows([]);
        }
      })
      .catch(() => {
        setError("Could not load bookings.");
        setRows([]);
      });
  }, []);

  const now = Date.now();
  const visible = (rows ?? [])
    .filter((b) => (show === "upcoming" ? b.status !== "cancelled" && new Date(b.end_time ?? b.start_time).getTime() >= now : true))
    .sort((a, b) => (show === "upcoming" ? new Date(a.start_time) - new Date(b.start_time) : new Date(b.start_time) - new Date(a.start_time)));

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Call bookings</h1>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

AdminBookings.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "contacts.view");
}
