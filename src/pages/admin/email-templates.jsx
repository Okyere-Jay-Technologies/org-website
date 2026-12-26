/**
 * Email template management UI: edit subject/HTML/text, live sandboxed preview,
 * and test delivery with honest provider acceptance status.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useEffect, useState } from "react";

export default function EmailTemplatesPage({ role, permissions = [] }) {
  const [templates, setTemplates] = useState([]);
  const [placeholders, setPlaceholders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);
  const [testTo, setTestTo] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/email-templates")
      .then((res) => res.json())
      .then((data) => {
        setTemplates(data.templates ?? []);
        setPlaceholders(data.placeholders ?? []);
        setSelected((data.templates ?? [])[0] ?? null);
      })
      .catch(() => setError("Could not load email templates."));
  }, []);

  async function handlePreview() {
    if (!selected) return;
    setError("");
    const res = await fetch("/api/admin/email-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "preview", key: selected.key, template: selected }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setPreview(data);
    else setError(data.error || "Preview failed.");
  }

  async function handleSave() {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/email-templates", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selected),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setNotice(`Saved template "${selected.key}".`);
    else setError(data.error || "Could not save template.");
    setBusy(false);
  }

  async function handleTestSend() {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/email-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test", key: selected.key, to: testTo }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (data.status === "accepted") setNotice(`Test email accepted by provider (id: ${data.providerId ?? "n/a"}).`);
      else if (data.status === "skipped_unconfigured") setNotice("Delivery skipped: no email provider is configured (set the Zoho SMTP_* variables or RESEND_API_KEY).");
      else setError(`Test email status: ${data.status} — ${data.error ?? "check email delivery logs"}`);
    } else {
      setError(data.error || "Test send failed.");
    }
    setBusy(false);
  }

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <h1 className="ojt-admin-h1">Email templates</h1>
        {notice && <p role="status" className="ojt-cms-success">{notice}</p>}
        {error && <p role="alert" className="ojt-form-error">{error}</p>}

        <div className="ojt-cms-split">
          <aside className="ojt-cms-panel">
            <h2 className="ojt-cms-h2">Templates</h2>
            <ul className="ojt-cms-list">
              {templates.map((t) => (
                <li key={t.key}>
                  <button
                    type="button"
                    className={`ojt-cms-list__btn${selected?.key === t.key ? " is-active" : ""}`}
                    onClick={() => { setSelected({ ...t }); setPreview(null); setNotice(""); setError(""); }}
                  >
                    <strong>{t.name}</strong>
                    <small>{t.category} &middot; {t.key}</small>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="ojt-cms-panel">
            {selected ? (
              <div>
                <h2 className="ojt-cms-h2">{selected.name}</h2>
                <p className="ojt-capability__text" style={{ marginBottom: 12 }}>
                  Placeholders: {placeholders.map((p) => <code key={p} style={{ marginRight: 6 }}>{`{{${p}}}`}</code>)}
                </p>
                <div className="ojt-field">
                  <label className="ojt-field__label">Subject</label>
                  <input value={selected.subject} onChange={(e) => setSelected({ ...selected, subject: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">HTML body</label>
                  <textarea rows={7} value={selected.html_body} onChange={(e) => setSelected({ ...selected, html_body: e.target.value })} />
                </div>
                <div className="ojt-field">
                  <label className="ojt-field__label">Plain-text body</label>
                  <textarea rows={5} value={selected.text_body} onChange={(e) => setSelected({ ...selected, text_body: e.target.value })} />
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
                  <button type="button" className="ojt-cms-btn ojt-cms-btn--secondary" onClick={handlePreview}>Preview</button>
                  <button type="button" disabled={busy} className="ojt-cms-btn ojt-cms-btn--primary" onClick={handleSave}>Save template</button>
                  <input
                    type="email"
                    placeholder="Test recipient email"
                    value={testTo}
                    onChange={(e) => setTestTo(e.target.value)}
                    style={{ maxWidth: 240, padding: "8px 12px" }}
                  />
                  <button type="button" disabled={busy} className="ojt-cms-btn ojt-cms-btn--secondary" onClick={handleTestSend}>Send test</button>
                </div>

                {preview && (
                  <div style={{ marginTop: 24 }}>
                    <h3 className="ojt-cms-h2">Preview: {preview.subject}</h3>
                    <iframe
                      title="Email HTML preview"
                      sandbox=""
                      srcDoc={preview.html}
                      style={{ width: "100%", height: 420, border: "1px solid var(--border)", borderRadius: 12, background: "#f4f7f8" }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <p className="ojt-empty">Select a template to edit or preview.</p>
            )}
          </section>
        </div>
      </div>
    </AdminLayout>
  );
}

EmailTemplatesPage.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "emails.view");
}
