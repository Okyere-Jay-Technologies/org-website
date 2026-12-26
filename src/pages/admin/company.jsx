/**
 * Admin > Company profile: contact details, social profiles, booking, messaging and legal
 * details shown across the site (header, footer, contact, leadership, legal pages).
 * Each card saves one setting; the API validates it and the public pages are refreshed.
 */
import AdminLayout from "@/components/admin/AdminLayout";
import { hasPermission } from "@/lib/rbac";
import { requireAdminPage } from "@/lib/supabase/auth";
import { useEffect, useState } from "react";

// Pages that show company details (footer is on all of them).
const REFRESH = ["/", "/about", "/services", "/industries", "/projects", "/blog", "/careers", "/partners", "/gallery", "/leadership", "/impact", "/faq", "/contact", "/book", "/privacy", "/terms"];

const SOCIALS = [
  ["linkedin", "LinkedIn"],
  ["x", "X (Twitter)"],
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["youtube", "YouTube"],
  ["tiktok", "TikTok"],
  ["github", "GitHub"],
];

function Field({ id, label, hint, children }) {
  return (
    <div className="ojt-field">
      <label htmlFor={id} className="ojt-field__label">
        {label}
      </label>
      {children}
      {hint && <p className="ojt-field__hint">{hint}</p>}
    </div>
  );
}

function Card({ title, description, settingKey, initial, canEdit, children }) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState({ busy: false, msg: "", error: "" });
  useEffect(() => setValue(initial), [initial]);

  async function save(e) {
    e.preventDefault();
    setState({ busy: true, msg: "", error: "" });
    const res = await fetch("/api/admin/site-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: settingKey, value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setState({ busy: false, msg: "", error: data.error || "Could not save." });
    setValue(data.value);
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths: REFRESH }),
    }).catch(() => null);
    setState({ busy: false, msg: "Saved. The website is updated.", error: "" });
  }

  return (
    <form className="ojt-cms-card" onSubmit={save} aria-labelledby={`card-${settingKey}`}>
      <div className="ojt-cms-card__head">
        <h2 id={`card-${settingKey}`}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <fieldset disabled={!canEdit || state.busy} className="ojt-cms-card__body">
        {children(value, setValue)}
      </fieldset>
      {canEdit && (
        <div className="ojt-cms-card__foot">
          {state.msg && <span role="status">{state.msg}</span>}
          {state.error && (
            <span className="ojt-form-error" role="alert">
              {state.error}
            </span>
          )}
          <button type="submit" className="ojt-cms-btn ojt-cms-btn--primary" disabled={state.busy}>
            {state.busy ? "Saving…" : "Save"}
          </button>
        </div>
      )}
    </form>
  );
}

const text = (value, set, key, id, props = {}) => (
  <input id={id} value={value?.[key] ?? ""} onChange={(e) => set({ ...value, [key]: e.target.value })} {...props} />
);

export default function CompanyProfile({ role, permissions = [] }) {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");
  const canEdit = hasPermission(permissions, "content.edit");

  useEffect(() => {
    fetch("/api/admin/site-settings")
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok) setSettings(data);
        else setError(data.error || "Could not load the company profile.");
      })
      .catch(() => setError("Could not load the company profile."));
  }, []);

  return (
    <AdminLayout role={role} permissions={permissions}>
      <div className="ojt-cms">
        <div className="ojt-cms__header">
          <h1 className="ojt-admin-h1">Company profile</h1>
        </div>
        <div className="ojt-cms-notice">
          <p>
            These details appear in the header, footer, contact page, leadership page and legal pages. Each card saves on
            its own. Empty social links are hidden on the site.
          </p>
        </div>
        {!canEdit && <p className="ojt-empty">You can view these settings. Ask an administrator for edit access.</p>}
        {error && (
          <p className="ojt-form-error" role="alert">
            {error}
          </p>
        )}
        {!settings && !error && <p>Loading…</p>}
        {settings && (
          <div className="ojt-cms-cards">
            <Card title="Main contact" description="Shown in the footer, contact page and emails." settingKey="email" initial={settings.email} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-email" label="Main email (Zoho mailbox)">
                  <input id="s-email" type="email" value={v ?? ""} onChange={(e) => set(e.target.value)} required />
                </Field>
              )}
            </Card>

            <Card title="Careers email" description="Where job seekers are told to write." settingKey="careersEmail" initial={settings.careersEmail} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-careers" label="Careers email">
                  <input id="s-careers" type="email" value={v ?? ""} onChange={(e) => set(e.target.value)} required />
                </Field>
              )}
            </Card>

            <Card title="Phone" settingKey="phone" initial={settings.phone} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-phone" label="Phone number as displayed" hint="Include the country code, e.g. +233 591 518 686.">
                  {text(v, set, "display", "s-phone", { required: true })}
                </Field>
              )}
            </Card>

            <Card title="WhatsApp" description="Used by the floating WhatsApp button and contact page." settingKey="whatsapp" initial={settings.whatsapp} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-wa" label="WhatsApp number" hint="Full international number, digits only, e.g. 233591518686. Leave empty to hide.">
                  <input id="s-wa" inputMode="numeric" value={v ?? ""} onChange={(e) => set(e.target.value)} />
                </Field>
              )}
            </Card>

            <Card title="Address" settingKey="address" initial={settings.address} canEdit={canEdit}>
              {(v, set) => (
                <>
                  <Field id="s-street" label="Street">{text(v, set, "street", "s-street", { required: true })}</Field>
                  <Field id="s-city" label="City">{text(v, set, "city", "s-city", { required: true })}</Field>
                  <Field id="s-country" label="Country">{text(v, set, "country", "s-country", { required: true })}</Field>
                  <Field id="s-postal" label="Postal or digital address">{text(v, set, "postalCode", "s-postal")}</Field>
                </>
              )}
            </Card>

            <Card title="Office hours" description="Hidden on the site until you tick “Show on the website”." settingKey="hours" initial={settings.hours} canEdit={canEdit}>
              {(v, set) => (
                <>
                  <Field id="s-days" label="Days">{text(v, set, "days", "s-days", { placeholder: "Monday to Friday" })}</Field>
                  <Field id="s-time" label="Times">{text(v, set, "time", "s-time", { placeholder: "08:00 to 17:00 GMT" })}</Field>
                  <label className="ojt-cms-check">
                    <input type="checkbox" checked={Boolean(v?.verified)} onChange={(e) => set({ ...v, verified: e.target.checked })} />
                    Show on the website (these hours are confirmed)
                  </label>
                </>
              )}
            </Card>

            <Card title="Social profiles" description="Full https links to the company pages. Shown as logo buttons in the footer and contact page." settingKey="socials" initial={settings.socials} canEdit={canEdit}>
              {(v, set) => (
                <>
                  {SOCIALS.map(([key, label]) => (
                    <Field key={key} id={`s-${key}`} label={label}>
                      <input
                        id={`s-${key}`}
                        type="url"
                        placeholder="https://"
                        value={(v && !Array.isArray(v) && v[key]) || ""}
                        onChange={(e) => set({ ...(Array.isArray(v) ? {} : v), [key]: e.target.value })}
                      />
                    </Field>
                  ))}
                </>
              )}
            </Card>

            <Card title="Online booking (Cal.com)" description="Powers /book, the contact page calendar and the “Book a call” buttons." settingKey="booking" initial={settings.booking} canEdit={canEdit}>
              {(v, set) => (
                <>
                  <label className="ojt-cms-check">
                    <input type="checkbox" checked={Boolean(v?.enabled)} onChange={(e) => set({ ...v, enabled: e.target.checked })} />
                    Accept bookings on the website
                  </label>
                  <Field id="s-cal" label="Cal.com link" hint="The part after cal.com/, e.g. okyerejay/15min. You can paste the full link.">
                    {text(v, set, "calLink", "s-cal")}
                  </Field>
                  <Field id="s-btitle" label="Heading">{text(v, set, "title", "s-btitle")}</Field>
                  <Field id="s-btext" label="Short description">
                    <textarea id="s-btext" rows={3} value={v?.text ?? ""} onChange={(e) => set({ ...v, text: e.target.value })} />
                  </Field>
                </>
              )}
            </Card>

            <Card title="Tagline" settingKey="tagline" initial={settings.tagline} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-tagline" label="Tagline (hero eyebrow)">
                  <input id="s-tagline" value={v ?? ""} onChange={(e) => set(e.target.value)} required maxLength={80} />
                </Field>
              )}
            </Card>

            <Card title="Footer message" description="The short statement under the logo in the footer and hero." settingKey="message" initial={settings.message} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-message" label="Short message">
                  <textarea id="s-message" rows={3} value={v ?? ""} onChange={(e) => set(e.target.value)} required maxLength={240} />
                </Field>
              )}
            </Card>

            <Card title="Company description" description="Used by search engines and link previews." settingKey="description" initial={settings.description} canEdit={canEdit}>
              {(v, set) => (
                <Field id="s-desc" label="Description">
                  <textarea id="s-desc" rows={4} value={v ?? ""} onChange={(e) => set(e.target.value)} required maxLength={400} />
                </Field>
              )}
            </Card>

            <Card title="Legal details" description="Shown in the Privacy Policy and Terms only when filled in. Never guess these." settingKey="legal" initial={settings.legal} canEdit={canEdit}>
              {(v, set) => (
                <>
                  <Field id="s-reg" label="Company registration number (Registrar-General)">{text(v, set, "companyRegistration", "s-reg")}</Field>
                  <Field id="s-dpc" label="Data Protection Commission registration number">{text(v, set, "dataProtectionRegistration", "s-dpc")}</Field>
                  <Field id="s-privacy" label="Privacy requests email (optional)">{text(v, set, "privacyEmail", "s-privacy", { type: "email" })}</Field>
                </>
              )}
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

CompanyProfile.layout = "none";

export async function getServerSideProps({ req, res }) {
  return requireAdminPage(req, res, "content.view");
}
