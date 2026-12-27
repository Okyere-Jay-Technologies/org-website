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

/** Company details every email carries. Built-in defaults; the live values come from getEmailBrand(). */
/** Sender used when EMAIL_FROM is not set: the company name with the main inbox. */
export const DEFAULT_EMAIL_FROM = "OKYERE JAY TECHNOLOGIES <hello@okyerejayconsult.tech>";

export const DEFAULT_EMAIL_BRAND = {
  companyName: "OKYERE JAY TECHNOLOGIES",
  tagline: "Engineering the future",
  siteUrl: "https://www.okyerejayconsult.tech",
  email: "hello@okyerejayconsult.tech",
  phone: "+233 591 518 686",
  address: "Lower Mccarthy Hills Avenue, Accra, Ghana",
  socials: [],
};

const INK = "#0a1317";
const TEAL = "#024d62";
const MUTED = "color:#4a5860;";
const BUTTON_STYLE = `display:inline-block;padding:13px 28px;border-radius:999px;background:${TEAL};color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;line-height:1.2;`;

/** Social profiles with a PNG icon in public/brand/social (built by scripts/build-email-icons.mjs). */
export const EMAIL_SOCIAL_ICONS = ["linkedin", "x", "facebook", "instagram", "youtube", "tiktok", "github", "threads", "whatsapp", "website"];

/** Small label above the message, e.g. "Enquiry · OJT-MSG-123", so the subject is not repeated as a heading. */
const CATEGORY_LABELS = {
  careers: "Careers",
  contact: "Enquiries",
  auth: "Your account",
  security: "Account security",
  system: "Notification",
  bookings: "Bookings",
  newsletter: "Newsletter",
};

/** A button plus the same address as plain text, for mail apps that block or break buttons. */
function buttonWithFallback(label, url) {
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0 0;"><tr><td style="border-radius:999px;background:${TEAL};"><a href="${escapeHtml(url)}" style="${BUTTON_STYLE}">${escapeHtml(label)}</a></td></tr></table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0 0;"><tr><td style="padding:12px 14px;border-radius:10px;background:#f4f7f8;border:1px solid #e1e8eb;font-size:12px;line-height:1.55;${MUTED}">Button not working? Copy and paste this address into your browser:<br/><span style="color:${TEAL};word-break:break-all;">${escapeHtml(url)}</span></td></tr></table>`;
}

function signatureBlock(signature, brand) {
  if (!signature?.name) return "";
  const contact = [brand.phone, signature.email || brand.email].filter(Boolean).map(escapeHtml).join(" &nbsp;&middot;&nbsp; ");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:32px;border-top:1px solid #e1e8eb;"><tr><td style="padding-top:20px;">
<p style="margin:0 0 2px;font-size:13px;${MUTED}">Kind regards,</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="border-left:3px solid ${TEAL};padding:2px 0 2px 12px;font-size:14px;line-height:1.55;${MUTED}">
<strong style="display:block;font-size:15px;color:${INK};">${escapeHtml(signature.name)}</strong>${signature.title ? `${escapeHtml(signature.title)}<br/>` : ""}<span style="color:${TEAL};font-weight:600;letter-spacing:0.02em;">${escapeHtml(brand.companyName)}</span><br/>${contact}
</td></tr></table></td></tr></table>`;
}

/** Social profile icons (https links only). Profiles without an icon fall back to their name. */
function socialIcons(socials, siteUrl) {
  const links = (socials ?? []).filter((s) => safeUrl(s.url).startsWith("https://"));
  if (!links.length) return "";
  const cells = links
    .map((s) => {
      const href = escapeHtml(safeUrl(s.url));
      const label = escapeHtml(s.label);
      const inner = EMAIL_SOCIAL_ICONS.includes(s.key)
        ? `<img src="${escapeHtml(`${siteUrl}/brand/social/${s.key}.png`)}" width="32" height="32" alt="${label}" style="display:block;border:0;width:32px;height:32px;" />`
        : `<span style="color:${TEAL};font-weight:600;font-size:12px;">${label}</span>`;
      return `<td style="padding:0 5px;"><a href="${href}" title="${label}" style="text-decoration:none;">${inner}</a></td>`;
    })
    .join("");
  return `<table role="presentation" align="center" cellspacing="0" cellpadding="0" style="margin:0 auto 16px;"><tr>${cells}</tr></table>`;
}

/**
 * Wraps inner email HTML in the branded, responsive OJT email shell: logo header with a small
 * category label (the subject is not repeated in the body), optional signature, social icons,
 * address and a short safety note. Every button also shows its address as text. `expiryNote`
 * explains when a one-time link stops working; `preheader` is the inbox preview line.
 */
export function wrapEmailHtml({ title, eyebrow, preheader, bodyHtml, companyName, supportEmail, actionLabel, actionUrl, footerNote, brand: brandIn, signature, expiryNote, unsubscribeUrl }) {
  const brand = { ...DEFAULT_EMAIL_BRAND, ...(brandIn ?? {}) };
  if (companyName) brand.companyName = companyName;
  if (supportEmail) brand.email = supportEmail;
  const siteUrl = safeUrl(brand.siteUrl).replace(/\/$/, "") || DEFAULT_EMAIL_BRAND.siteUrl;
  const siteHost = siteUrl.replace(/^https:\/\//, "");
  const logoUrl = `${siteUrl}/brand/logo-lockup-dark.png`;
  const safeAction = actionUrl ? safeUrl(actionUrl) : "";
  const buttonBlock = safeAction && actionLabel ? buttonWithFallback(actionLabel, safeAction) : "";
  const expiryBlock = expiryNote
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0 0;"><tr><td style="padding:12px 14px;border-radius:10px;background:#fff8e6;border:1px solid #f1dfae;font-size:13px;line-height:1.55;color:#6b5200;"><strong>Link expiry:</strong> ${escapeHtml(expiryNote)}</td></tr></table>`
    : "";
  const preview = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(preheader)}${"&#8199;&#847;".repeat(40)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(title)}</title>
  <style>
    @media (max-width: 620px) {
      .ojt-pad { padding-left: 22px !important; padding-right: 22px !important; }
      .ojt-outer { padding: 12px 8px !important; }
      .ojt-head td { display: block !important; width: 100% !important; }
      .ojt-eyebrow { text-align: left !important; padding-top: 12px !important; white-space: normal !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#eef3f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f1c22;-webkit-text-size-adjust:100%;">
  ${preview}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="ojt-outer" style="background:#eef3f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;border:1px solid #dde6ea;overflow:hidden;">
          <tr>
            <td class="ojt-pad" style="background:${INK};padding:22px 36px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="ojt-head"><tr>
                <td style="vertical-align:middle;"><a href="${escapeHtml(siteUrl)}" style="text-decoration:none;"><img src="${escapeHtml(logoUrl)}" width="168" height="45" alt="${escapeHtml(brand.companyName)}" style="display:block;border:0;height:45px;width:168px;color:#ffffff;font-size:14px;font-weight:700;letter-spacing:0.08em;" /></a></td>
                ${eyebrow ? `<td align="right" class="ojt-eyebrow" style="vertical-align:middle;white-space:nowrap;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#7fd3e6;">${escapeHtml(eyebrow)}</td>` : ""}
              </tr></table>
            </td>
          </tr>
          <tr><td style="height:4px;line-height:4px;font-size:0;background:${TEAL};background-image:linear-gradient(90deg,${TEAL},#0a8fa8);">&nbsp;</td></tr>
          <tr>
            <td class="ojt-pad" style="padding:36px 36px 32px;font-size:15px;line-height:1.7;color:#0f1c22;">
              ${bodyHtml}
              ${buttonBlock}
              ${expiryBlock}
              ${signatureBlock(signature, brand)}
            </td>
          </tr>
          <tr>
            <td class="ojt-pad" align="center" style="padding:26px 36px 28px;background:#f4f7f8;border-top:1px solid #e1e8eb;font-size:12px;line-height:1.65;text-align:center;${MUTED}">
              ${socialIcons(brand.socials, siteUrl)}
              <p style="margin:0 0 4px;font-size:13px;"><strong style="color:${INK};letter-spacing:0.04em;">${escapeHtml(brand.companyName)}</strong></p>
              <p style="margin:0 0 4px;">${escapeHtml(brand.tagline)}<br/>${escapeHtml(brand.address)}</p>
              <p style="margin:0 0 14px;"><a href="${escapeHtml(siteUrl)}" style="color:${TEAL};text-decoration:none;font-weight:600;">${escapeHtml(siteHost)}</a> &nbsp;&middot;&nbsp; <a href="mailto:${escapeHtml(brand.email)}" style="color:${TEAL};text-decoration:none;">${escapeHtml(brand.email)}</a>${brand.phone ? ` &nbsp;&middot;&nbsp; ${escapeHtml(brand.phone)}` : ""}</p>
              ${safeUrl(unsubscribeUrl || "").startsWith("https://") ? `<p style="margin:0 0 10px;font-size:12px;">You are receiving this because you subscribed to updates from ${escapeHtml(brand.companyName)}. <a href="${escapeHtml(safeUrl(unsubscribeUrl))}" style="color:${TEAL};font-weight:600;">Unsubscribe</a></p>` : ""}
              <p style="margin:0;font-size:11px;color:#6b7a82;">For your safety: we never ask for passwords or payment details by email, and our links only lead to ${escapeHtml(siteHost)} or cal.com.${footerNote ? ` ${escapeHtml(footerNote)}.` : ""}</p>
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
  contact_reply: {
    key: "contact_reply",
    name: "Reply to a contact enquiry",
    category: "contact",
    subject: "Re: {{subject}} [{{message_reference}}]",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>{{message_body}}</p>` +
      `<p style="margin-top:24px;font-size:13px;color:#4a5860;">Your reference: <strong>{{message_reference}}</strong>. Reply to this email to continue the conversation; please keep the reference in the subject.</p>` +
      `<blockquote style="margin:16px 0 0;padding:10px 14px;border-left:3px solid #e1e8eb;font-size:13px;color:#4a5860;"><strong>Your message:</strong><br/>{{original_message}}</blockquote>`,
    text_body:
      "Hi {{user_name}},\n\n{{message_body}}\n\nYour reference: {{message_reference}}. Reply to this email to continue the conversation.\n\n> Your message:\n> {{original_message}}\n\nBook a call: {{action_url}}",
    action_label: "Book a call with us",
  },
  client_message: {
    key: "client_message",
    name: "New email to a client (started by staff)",
    category: "contact",
    subject: "{{subject}} [{{message_reference}}]",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>{{message_body}}</p>` +
      `<p style="margin-top:24px;font-size:13px;color:#4a5860;">Your reference: <strong>{{message_reference}}</strong>. Reply to this email to continue the conversation; please keep the reference in the subject.</p>`,
    text_body:
      "Hi {{user_name}},\n\n{{message_body}}\n\nYour reference: {{message_reference}}. Reply to this email to continue the conversation.\n\nBook a call: {{action_url}}",
    action_label: "Book a call with us",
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
  newsletter_confirm: {
    key: "newsletter_confirm",
    name: "Newsletter: confirm subscription",
    category: "newsletter",
    subject: "Please confirm your subscription to {{company_name}}",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>Thanks for signing up for updates from {{company_name}}: {{subject}}. Please confirm that this is your email address and that you want to receive them.</p>` +
      `<p>If you did not sign up, ignore this email and you will not hear from us.</p>`,
    text_body:
      "Hi {{user_name}},\n\nThanks for signing up for updates from {{company_name}}: {{subject}}. Please confirm your subscription:\n{{action_url}}\n\nIf you did not sign up, ignore this email and you will not hear from us.",
    action_label: "Confirm subscription",
  },
  newsletter: {
    key: "newsletter",
    name: "Newsletter / alert",
    category: "newsletter",
    subject: "{{subject}}",
    html_body: `<p>Hi {{user_name}},</p><p>{{message_body}}</p>`,
    text_body: "Hi {{user_name}},\n\n{{message_body}}\n\n{{action_url}}\n\nUnsubscribe: {{unsubscribe_url}}",
    action_label: "",
  },
  call_invitation: {
    key: "call_invitation",
    name: "Call invitation (book a time)",
    category: "contact",
    subject: "Book a call with {{company_name}}{{reference_suffix}}",
    html_body:
      `<p>Hi {{user_name}},</p>` +
      `<p>Thank you for your interest in {{company_name}}. We would love to speak with you. Please choose a time that suits you using the button below; you will receive a calendar invite and a video link straight away.</p>` +
      `<p>{{message_body}}</p>`,
    text_body:
      "Hi {{user_name}},\n\nThank you for your interest in {{company_name}}. We would love to speak with you. Please choose a time that suits you; you will receive a calendar invite and a video link straight away.\n\n{{message_body}}\n\nChoose a time: {{action_url}}",
    action_label: "Choose a time",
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
  "original_message",
  "role_name",
  "company_name",
  "support_email",
  "action_url",
  "booking_status",
  "booking_status_lower",
  "booking_time",
  "booking_location",
  "reference_suffix",
  "unsubscribe_url",
];

/** Shown under one-time links. /api/auth/confirm enforces these limits (see authLinks.js). */
export const LINK_EXPIRY_NOTES = {
  password_reset: "For your security this link works once and expires 60 minutes after it was sent. If it has expired, request a new one from the sign-in page.",
  staff_invitation: "For your security this link works once and expires within 24 hours. If it has expired, ask your administrator to send a new invitation.",
  newsletter_confirm: "This confirmation link expires after 7 days. If it has expired, simply sign up again on our website.",
};

function emailEyebrow(template, vars) {
  const label = template.key?.startsWith("booking") ? CATEGORY_LABELS.bookings : CATEGORY_LABELS[template.category] ?? "";
  // Only enquiry and application emails carry a reference; account emails never show one.
  const reference = template.category === "contact" ? vars.message_reference : template.category === "careers" ? vars.application_reference : "";
  return [label, reference].filter(Boolean).join(" \u00b7 ");
}

/** Inbox preview text: the first real sentence of the plain-text body, skipping the greeting. */
function previewLine(text) {
  const line = String(text ?? "")
    .split(/\n+/)
    .map((l) => l.trim())
    // Skip the greeting and any line holding a link (scheme:...), so no URL reaches the preview.
    .find((l) => l && !/^(hi|hello|dear)\b.*,$/i.test(l) && !/[a-z][\w+.-]*:(?!\s)/i.test(l));
  return line ? (line.length > 140 ? `${line.slice(0, 137)}...` : line) : "";
}

/**
 * Renders a template (custom DB override or built-in default) with placeholders,
 * returning { subject, html, text }.
 */
export function renderEmailTemplate(template, variables = {}, { brand, signature } = {}) {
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
    eyebrow: emailEyebrow(template, vars),
    preheader: previewLine(interpolate(template.text_body, vars, { escape: false })),
    bodyHtml: rawBodyHtml,
    companyName: vars.company_name,
    supportEmail: vars.support_email,
    actionLabel: vars.action_label || template.action_label,
    actionUrl: vars.action_url,
    unsubscribeUrl: vars.unsubscribe_url,
    footerNote: template.category === "system" ? "Manage preferences in Account Settings" : undefined,
    brand,
    signature,
    expiryNote: LINK_EXPIRY_NOTES[template.key],
  });
  let text = interpolate(template.text_body, vars, { escape: false });
  if (LINK_EXPIRY_NOTES[template.key]) text += `\n\n${LINK_EXPIRY_NOTES[template.key]}`;
  if (signature?.name) text += `\n\n${[signature.name, signature.title, vars.company_name].filter(Boolean).join("\n")}`;
  return { subject, html, text };
}
