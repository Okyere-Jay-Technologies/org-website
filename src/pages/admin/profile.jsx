/**
 * Self-service account profile, security (password/sessions), notification
 * & communication preferences, and effective permissions viewer.
 */
import ActiveSessions from "@/components/admin/ActiveSessions";
import AdminLayout from "@/components/admin/AdminLayout";
import { Avatar, refreshAdminMe } from "@/components/admin/AdminAvatar";
import { ImageField } from "@/components/admin/CmsListPage";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function ProfilePage({ role, permissions = [] }) {
  const router = useRouter();
  const fromAuthLink = router.query?.reset === "1";
  const [profile, setProfile] = useState({ full_name: "", job_title: "", department: "", phone: "", bio: "", avatar_url: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [prefs, setPrefs] = useState({
    email_notifications: true,
    in_app_notifications: true,
    application_alerts: true,
    contact_alerts: true,
    security_alerts: true,
    reminder_emails: true,
    marketing_opt_in: false,
    digest_frequency: "instant",
  });
  const [effective, setEffective] = useState(permissions);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data?.profile) setProfile(data.profile);
        if (data?.preferences) setPrefs(data.preferences);
        if (data?.email) setEmail(data.email);
        if (data?.permissions) setEffective(data.permissions);
      })
      .catch(() => setError("Could not load profile."));
  }, []);

  async function save(payload, okMsg) {
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.signedOut) {
      window.location.assign("/login?reason=signed_out");
      return;
    }
    if (res.ok) {
      setNotice(data.message || okMsg);
      if (payload.profile) refreshAdminMe({ name: payload.profile.full_name || "", email, avatar: payload.profile.avatar_url || "", title: payload.profile.job_title || "" });
    }
    else setError(data.error || "Update failed.");
  }

  return (
    <AdminLayout role={role} permissions={effective}>
      <div className="ojt-cms">
        <div className="ojt-profile-hero">
          <Avatar name={profile.full_name} email={email} src={profile.avatar_url} size={72} />
          <div>
            <h1 className="ojt-admin-h1">{profile.full_name || "My profile"}</h1>
            <p className="ojt-cms-muted">{[profile.job_title, email].filter(Boolean).join(" · ") || "Profile, security and notification settings"}</p>
          </div>
        </div>
        {fromAuthLink && (
          <div className="ojt-cms-notice" role="status">
            <p>
              <strong>Your link was verified.</strong> Set a new password in the <em>Security</em> section below to finish.
            </p>
          </div>
        )}
        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}

        <div className="ojt-cms-grid-2">
          <section className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Account details</h2>
            <div className="ojt-field">
              <label htmlFor="field-avatar_url" className="ojt-field__label">Profile photo</label>
              <ImageField
                field={{ key: "avatar_url", folder: "avatars", savedHint: "Uploaded. Click Save profile to use it." }}
                value={profile.avatar_url ?? ""}
                onChange={(url) => setProfile({ ...profile, avatar_url: url })}
              />
              <p id="field-avatar_url-help" className="ojt-cms-help">A square PNG, JPEG or WebP up to 3 MB, or an https:// image link. Shown in the admin top bar and sidebar.</p>
            </div>
            <div className="ojt-field">
              <label htmlFor="pf-email" className="ojt-field__label">Email address</label>
              <input id="pf-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="ojt-field">
              <label htmlFor="pf-name" className="ojt-field__label">Full name</label>
              <input id="pf-name" autoComplete="name" value={profile.full_name ?? ""} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
              <p className="ojt-cms-help">Used as your signature when you reply to enquiries.</p>
            </div>
            <div className="ojt-field">
              <label htmlFor="pf-title" className="ojt-field__label">Job title</label>
              <input id="pf-title" value={profile.job_title ?? ""} onChange={(e) => setProfile({ ...profile, job_title: e.target.value })} />
            </div>
            <div className="ojt-field">
              <label htmlFor="pf-dept" className="ojt-field__label">Department</label>
              <input id="pf-dept" value={profile.department ?? ""} onChange={(e) => setProfile({ ...profile, department: e.target.value })} />
            </div>
            <div className="ojt-field">
              <label htmlFor="pf-phone" className="ojt-field__label">Phone</label>
              <input id="pf-phone" type="tel" autoComplete="tel" value={profile.phone ?? ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={() => save({ email, profile }, "Profile saved.")}>
              Save profile
            </button>
          </section>

          <section className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Notification &amp; email preferences</h2>
            {[
              ["email_notifications", "Email notifications"],
              ["in_app_notifications", "In-app notifications"],
              ["application_alerts", "Job application updates"],
              ["contact_alerts", "Contact enquiry alerts"],
              ["security_alerts", "Account security alerts"],
              ["reminder_emails", "Scheduled reminder emails"],
              ["marketing_opt_in", "Product updates & announcements (opt-in)"],
            ].map(([key, label]) => (
              <label key={key} className="ojt-perm-item" style={{ marginBottom: 10 }}>
                <input type="checkbox" checked={Boolean(prefs[key])} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })} />
                <span>{label}</span>
              </label>
            ))}
            <div className="ojt-field" style={{ marginTop: 12 }}>
              <label className="ojt-field__label">Email frequency</label>
              <select value={prefs.digest_frequency} onChange={(e) => setPrefs({ ...prefs, digest_frequency: e.target.value })}>
                <option value="instant">Instant</option>
                <option value="daily">Daily digest</option>
                <option value="weekly">Weekly digest</option>
                <option value="off">Off</option>
              </select>
            </div>
            <button type="button" className="ojt-cms-btn ojt-cms-btn--primary" onClick={() => save({ preferences: prefs }, "Preferences saved.")}>
              Save preferences
            </button>
          </section>

          <section className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Security &amp; sessions</h2>
            <div className="ojt-field">
              <label htmlFor="pf-password" className="ojt-field__label">New password (min 10 chars, upper, lower, digit, symbol)</label>
              <input id="pf-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="ojt-cms-actions">
              <button
                type="button"
                className="ojt-cms-btn ojt-cms-btn--primary"
                onClick={() => save({ password }, "Password updated.").then(() => setPassword(""))}
              >
                Update password
              </button>
              <button
                type="button"
                className="ojt-cms-btn ojt-cms-btn--secondary"
                onClick={() => save({ action: "sign_out_all" }, "All active sessions revoked.")}
              >
                Sign out everywhere
              </button>
            </div>
            <p className="ojt-cms-muted">Changing your password signs out every other device. Sign out everywhere includes this one.</p>
            <ActiveSessions />
          </section>

          <section className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">My effective permissions ({effective.length})</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {effective.map((p) => (
                <code key={p} className="ojt-status-pill">{p}</code>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

ProfilePage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "dashboard.view");
}
