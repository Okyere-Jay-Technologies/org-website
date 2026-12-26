/**
 * Pure email-provider helpers (no path aliases, directly unit-testable).
 */
/** Which provider sends mail: EMAIL_PROVIDER wins; otherwise SMTP if configured, else Resend. */
export function getEmailProvider(env = process.env) {
  const explicit = String(env.EMAIL_PROVIDER ?? "").toLowerCase();
  if (explicit === "smtp" || explicit === "resend") return explicit;
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) return "smtp";
  if (env.RESEND_API_KEY) return "resend";
  return null;
}

/** Maps an SMTP error to an honest delivery status: 4xx and network faults retry, 5xx fail. */
export function classifySmtpError(error) {
  const code = Number(error?.responseCode);
  if (code >= 500) return "failed";
  if (code >= 400) return "retrying";
  if (error?.code === "EAUTH" || error?.code === "EENVELOPE") return "failed";
  return "retrying"; // ECONNECTION, ETIMEDOUT, ESOCKET, DNS errors
}
