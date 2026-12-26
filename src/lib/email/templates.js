/**
 * Centralized, responsive email template engine (zero path aliases, directly unit-testable).
 *
 * Security:
 * - Every interpolated placeholder in HTML is strictly escaped against XSS.
 * - {{action_url}} only accepts http:, https:, or mailto: URLs.
 * - Plain-text alternative is always generated alongside HTML.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeUrl(value) {
  const str = String(value ?? "").trim();
  if (!str) return "";
  try {
    const u = new URL(str);
    return ["http:", "https:", "mailto:"].includes(u.protocol) ? u.toString() : "";
  } catch {
    return "";
  }
}

/** Replaces {{placeholder}} tokens. Escapes HTML when `escape` is true. */
export function interpolate(template, variables = {}, { escape = false } = {}) {
  return String(template ?? "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const raw = variables[key];
    if (raw === undefined || raw === null) return "";
    if (escape && key.endsWith("_url")) return escapeHtml(safeUrl(raw));
    return escape ? escapeHtml(raw) : String(raw);
  });
}

/** Wraps inner email HTML in the branded, responsive OJT email shell. */
export function wrapEmailHtml({ title, bodyHtml, companyName = "OKYERE JAY TECHNOLOGIES", supportEmail = "hello@okyerejayconsult.tech", actionLabel, actionUrl, footerNote }) {
  const safeAction = actionUrl ? safeUrl(actionUrl) : "";
  const buttonBlock =
    safeAction && actionLabel
      ? `<p style="margin:28px 0;"><a href="${escapeHtml(safeAction)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#024d62;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;">${escapeHtml(actionLabel)}</a></p>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f7f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f1c22;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f7f8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:14px;border:1px solid #e1e8eb;overflow:hidden;">
          <tr>
            <td style="background:#0a1317;padding:24px 32px;">
              <span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:#3fb3c8;margin-right:10px;vertical-align:middle;"></span>
              <span style="color:#ffffff;font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;vertical-align:middle;">${escapeHtml(companyName)}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;font-size:15px;line-height:1.65;color:#0f1c22;">
              <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#0a1317;">${escapeHtml(title)}</h1>
              ${bodyHtml}
              ${buttonBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#f4f7f8;border-top:1px solid #e1e8eb;font-size:12px;line-height:1.5;color:#4a5860;">
              <p style="margin:0 0 6px;">${escapeHtml(companyName)} &middot; Lower Mccarthy Hills Avenue, Accra, Ghana</p>
              <p style="margin:0;">Questions? Contact <a href="mailto:${escapeHtml(supportEmail)}" style="color:#024d62;">${escapeHtml(supportEmail)}</a>${footerNote ? ` &middot; ${escapeHtml(footerNote)}` : ""}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const DEFAULT_EMAIL_TEMPLATES = {
  application_confirmation: {
    key: "application_confirmation",
    name: "Job application confirmation",
    category: "careers",
    subject: "Application received ({{application_reference}}) — {{job_title}}",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>Thank you for applying for <strong>{{job_title}}</strong> at {{company_name}}. We have received your application and recorded it under reference <strong>{{application_reference}}</strong>.</p>` +
      `<p><strong>Submitted:</strong> {{submission_date}}</p>` +
      `<p>Our recruitment team will review your submission and reach out if your profile matches what we need for this stage.</p>`,
    text_body:
      "Hi {{user_name}},\n\nThank you for applying for {{job_title}} at {{company_name}}.\nReference: {{application_reference}}\nSubmitted: {{submission_date}}\n\nOur recruitment team will review your submission and be in touch.\n\n— {{company_name}}\n{{support_email}}",
    action_label: "Explore our company",
  },
  application_admin_alert: {
    key: "application_admin_alert",
    name: "New job application (HR alert)",
    category: "careers",
    subject: "New application [{{application_reference}}]: {{job_title}} — {{user_name}}",
    html_body:
      `<p>A new job application has been submitted.</p>` +
      `<p><strong>Reference:</strong> {{application_reference}}<br/><strong>Role:</strong> {{job_title}}<br/><strong>Applicant:</strong> {{user_name}} ({{user_email}})<br/><strong>Submitted:</strong> {{submission_date}}</p>` +
      `<p><strong>Cover note:</strong><br/>{{message_body}}</p>`,
    text_body:
      "New job application\nReference: {{application_reference}}\nRole: {{job_title}}\nApplicant: {{user_name}} ({{user_email}})\nSubmitted: {{submission_date}}\n\nCover note:\n{{message_body}}\n\nReview in admin: {{action_url}}",
    action_label: "Review application",
  },
  application_status_update: {
    key: "application_status_update",
    name: "Job application status update",
    category: "careers",
    subject: "Update on your application ({{application_reference}}) — {{job_title}}",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>The status of your application for <strong>{{job_title}}</strong> (ref: <strong>{{application_reference}}</strong>) has been updated to <strong>{{application_status}}</strong>.</p>` +
      `<p>{{message_body}}</p>`,
    text_body:
      "Hi {{user_name}},\n\nYour application for {{job_title}} (ref: {{application_reference}}) is now: {{application_status}}.\n\n{{message_body}}\n\n— {{company_name}}",
    action_label: "Visit careers",
  },
  contact_acknowledgement: {
    key: "contact_acknowledgement",
    name: "Contact enquiry acknowledgement",
    category: "contact",
    subject: "We received your message ({{message_reference}})",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>Thank you for contacting {{company_name}}. We have received your enquiry and logged it under reference <strong>{{message_reference}}</strong>.</p>` +
      `<p><strong>Submitted:</strong> {{submission_date}}</p>` +
      `<p>A member of our team will respond shortly.</p>`,
    text_body:
      "Hi {{user_name}},\n\nThank you for contacting {{company_name}}. Your enquiry has been received.\nReference: {{message_reference}}\nSubmitted: {{submission_date}}\n\nWe will respond shortly.\n\n— {{company_name}}\n{{support_email}}",
    action_label: "Visit website",
  },
  contact_admin_alert: {
    key: "contact_admin_alert",
    name: "New contact enquiry (admin alert)",
    category: "contact",
    subject: "Contact enquiry [{{message_reference}}]: {{subject}}",
    html_body:
      `<p>A new contact enquiry has arrived.</p>` +
      `<p><strong>Reference:</strong> {{message_reference}}<br/><strong>From:</strong> {{user_name}} ({{user_email}})<br/><strong>Subject:</strong> {{subject}}<br/><strong>Submitted:</strong> {{submission_date}}</p>` +
      `<p><strong>Message:</strong><br/>{{message_body}}</p>`,
    text_body:
      "New contact enquiry\nReference: {{message_reference}}\nFrom: {{user_name}} ({{user_email}})\nSubject: {{subject}}\nSubmitted: {{submission_date}}\n\n{{message_body}}\n\nView inbox: {{action_url}}",
    action_label: "Open inbox",
  },
  staff_invitation: {
    key: "staff_invitation",
    name: "Staff account invitation",
    category: "auth",
    subject: "You're invited to {{company_name}} Admin",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>You have been invited to join the {{company_name}} platform as <strong>{{role_name}}</strong>.</p>` +
      `<p>Click the button below to activate your account and set a strong password.</p>`,
    text_body:
      "Hi {{user_name}},\n\nYou have been invited to {{company_name}} Admin as {{role_name}}.\nActivate your account: {{action_url}}\n\n— {{company_name}}",
    action_label: "Accept invitation",
  },
  account_activation: {
    key: "account_activation",
    name: "Account activated",
    category: "auth",
    subject: "Your {{company_name}} account is now active",
    html_body: `<p>Hi {{user_name}},</p><p>Your account ({{user_email}}) is active and ready to use.</p>`,
    text_body: "Hi {{user_name}},\n\nYour account ({{user_email}}) is active.\nSign in: {{action_url}}",
    action_label: "Sign in",
  },
  welcome_email: {
    key: "welcome_email",
    name: "Welcome email",
    category: "auth",
    subject: "Welcome to {{company_name}}",
    html_body: `<p>Hi {{user_name}},</p><p>Welcome aboard! Your access has been configured with least-privilege defaults. Contact {{support_email}} if you need additional permissions.</p>`,
    text_body: "Hi {{user_name}},\n\nWelcome to {{company_name}}.\nOpen dashboard: {{action_url}}",
    action_label: "Go to dashboard",
  },
  email_verification: {
    key: "email_verification",
    name: "Email verification",
    category: "auth",
    subject: "Verify your email address — {{company_name}}",
    html_body: `<p>Hi {{user_name}},</p><p>Please confirm your email address ({{user_email}}) to finish securing your account.</p>`,
    text_body: "Hi {{user_name}},\n\nVerify your email ({{user_email}}): {{action_url}}",
    action_label: "Verify email",
  },
  password_reset: {
    key: "password_reset",
    name: "Password reset request",
    category: "security",
    subject: "Reset your password — {{company_name}}",
    html_body: `<p>Hi {{user_name}},</p><p>We received a request to reset the password for <strong>{{user_email}}</strong>. If you did not request this, you can safely ignore this email.</p>`,
    text_body: "Hi {{user_name}},\n\nReset your password: {{action_url}}\n\nIf you did not request this, ignore this email.",
    action_label: "Reset password",
  },
  password_changed: {
    key: "password_changed",
    name: "Password changed security alert",
    category: "security",
    subject: "Security alert: your password was changed",
    html_body: `<p>Hi {{user_name}},</p><p>The password for <strong>{{user_email}}</strong> was changed on {{submission_date}}. If you did not make this change, contact {{support_email}} immediately.</p>`,
    text_body: "Hi {{user_name}},\n\nThe password for {{user_email}} was changed on {{submission_date}}. If this was not you, contact {{support_email}} immediately.",
    action_label: "Review security",
  },
  email_changed: {
    key: "email_changed",
    name: "Email address change alert",
    category: "security",
    subject: "Security alert: account email updated",
    html_body: `<p>Hi {{user_name}},</p><p>Your account email address was updated to <strong>{{user_email}}</strong> on {{submission_date}}.</p>`,
    text_body: "Hi {{user_name}},\n\nYour account email was updated to {{user_email}} on {{submission_date}}.",
    action_label: "Review account",
  },
  security_alert: {
    key: "security_alert",
    name: "Account security alert",
    category: "security",
    subject: "Security alert — {{subject}}",
    html_body: `<p>Hi {{user_name}},</p><p>{{message_body}}</p><p><strong>Recorded:</strong> {{submission_date}}</p>`,
    text_body: "Hi {{user_name}},\n\n{{message_body}}\nRecorded: {{submission_date}}",
    action_label: "Open account settings",
  },
  reminder_notification: {
    key: "reminder_notification",
    name: "Scheduled reminder",
    category: "system",
    subject: "Reminder: {{subject}}",
    html_body: `<p>Hi {{user_name}},</p><p><strong>{{subject}}</strong></p><p>{{message_body}}</p>`,
    text_body: "Hi {{user_name}},\n\nReminder: {{subject}}\n\n{{message_body}}\n\n{{action_url}}",
    action_label: "View in admin",
  },
  booking_admin_alert: {
    key: "booking_admin_alert",
    name: "Call booked, rescheduled or cancelled (admin alert)",
    category: "contact",
    subject: "{{booking_status}}: {{user_name}}, {{booking_time}}",
    html_body:
      `<p>A call booking was <strong>{{booking_status_lower}}</strong> through the website.</p>` +
      `<p><strong>Who:</strong> {{user_name}} ({{user_email}})<br/><strong>When:</strong> {{booking_time}}<br/><strong>Event:</strong> {{subject}}<br/><strong>Where:</strong> {{booking_location}}</p>` +
      `<p><strong>Notes from the guest:</strong><br/>{{message_body}}</p>`,
    text_body:
      "Call {{booking_status_lower}}\nWho: {{user_name}} ({{user_email}})\nWhen: {{booking_time}}\nEvent: {{subject}}\nWhere: {{booking_location}}\n\nNotes:\n{{message_body}}\n\nAll bookings: {{action_url}}",
    action_label: "Open bookings",
  },
  platform_announcement: {
    key: "platform_announcement",
    name: "Platform announcement",
    category: "system",
    subject: "{{subject}} — {{company_name}}",
    html_body: `<p>Hi {{user_name}},</p><p>{{message_body}}</p>`,
    text_body: "Hi {{user_name}},\n\n{{message_body}}\n\n— {{company_name}}",
    action_label: "Open dashboard",
  },
};

export const TEMPLATE_PLACEHOLDERS = [
  "user_name",
  "user_email",
  "job_title",
  "application_reference",
  "application_status",
  "submission_date",
  "message_reference",
  "subject",
  "message_body",
  "role_name",
  "company_name",
  "support_email",
  "action_url",
  "booking_status",
  "booking_status_lower",
  "booking_time",
  "booking_location",
];

/**
 * Renders a template (custom DB override or built-in default) with placeholders,
 * returning { subject, html, text }.
 */
export function renderEmailTemplate(template, variables = {}) {
  const vars = {
    company_name: "OKYERE JAY TECHNOLOGIES",
    support_email: "hello@okyerejayconsult.tech",
    submission_date: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
    ...variables,
  };
  const subject = interpolate(template.subject, vars, { escape: false }).replace(/[\r\n]+/g, " ").trim();
  // Preserve line breaks inside escaped message_body for readability.
  const htmlVars = { ...vars };
  const rawBodyHtml = interpolate(template.html_body, htmlVars, { escape: true }).replace(/\n/g, "<br/>");
  const html = wrapEmailHtml({
    title: subject,
    bodyHtml: rawBodyHtml,
    companyName: vars.company_name,
    supportEmail: vars.support_email,
    actionLabel: template.action_label,
    actionUrl: vars.action_url,
    footerNote: template.category === "system" ? "Manage preferences in Account Settings" : undefined,
  });
  const text = interpolate(template.text_body, vars, { escape: false });
  return { subject, html, text };
}
