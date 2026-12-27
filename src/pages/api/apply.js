/**
 * POST /api/apply
 * Validates job application, verifies Turnstile & CV magic bytes/size/ext,
 * generates reference number, stores record & CV in private Supabase storage,
 * triggers branded applicant confirmation + HR alert emails (idempotent),
 * and emits an in-app notification for HR.
 */
import { guardPost } from "@/lib/apiGuard";
import { sendTemplatedEmail } from "@/lib/email/service";
import { createNotification } from "@/lib/notifications";
import { rateLimit } from "@/lib/rateLimit";
import { generateReference, isValidCvBuffer, makeIdempotencyKey } from "@/lib/security";
import { applications } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { clientIp, verifyTurnstile } from "@/lib/turnstile";
import { validateApply } from "@/lib/validation";
import { DEFAULT_EMAIL_FROM } from "@/lib/email/templates";

const limiter = rateLimit({ name: "apply", window: 5 * 60_000, max: 3 });
const MAX_CV_BYTES = 3 * 1024 * 1024;
const ALLOWED_EXTS = ["pdf", "doc", "docx"];

export default async function handler(req, res) {
  if (!guardPost(req, res, { maxBytes: 5 * 1024 * 1024 })) return;
  if (!(await limiter.consume(req, res))) {
    return res.status(429).json({ error: "Too many applications from this connection. Please try again later." });
  }

  if (req.body?.website) return res.status(200).json({ ok: true });

  const result = validateApply(req.body);
  if (!result.ok) return res.status(422).json({ errors: result.errors });

  const turnstile = await verifyTurnstile(req.body["cf-turnstile-response"], { action: "apply", remoteip: clientIp(req) });
  if (!turnstile.ok) return res.status(422).json({ errors: { form: turnstile.error } });

  const { name, email, role, cover } = result.fields;
  const displayRole = role || "General application";

  let attachment = null;
  let decodedCv = null;
  if (req.body.cv) {
    if (typeof req.body.cv !== "object" || !req.body.cv.name || !req.body.cv.data) {
      return res.status(422).json({ errors: { cv: "Invalid file data." } });
    }
    const decoded = Buffer.from(req.body.cv.data, "base64");
    if (decoded.byteLength === 0) return res.status(422).json({ errors: { cv: "CV file is empty." } });
    if (decoded.byteLength > MAX_CV_BYTES) return res.status(422).json({ errors: { cv: "CV must be 3 MB or smaller." } });
    const ext = (req.body.cv.name ?? "").split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      return res.status(422).json({ errors: { cv: "CV must be a PDF, DOC or DOCX file." } });
    }
    if (!isValidCvBuffer(ext, decoded)) {
      return res.status(422).json({ errors: { cv: "File content does not match a valid PDF, DOC or DOCX document." } });
    }
    decodedCv = decoded;
    attachment = { filename: req.body.cv.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100), content: req.body.cv.data };
  }

  const from = process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM;
  const to = process.env.CAREERS_TO ?? "jobs@okyerejayconsult.tech";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.okyerejayconsult.tech";

  const bucket = Math.floor(Date.now() / (10 * 60_000));
  const idempBase = req.headers["x-idempotency-key"]
    ? String(req.headers["x-idempotency-key"]).slice(0, 64)
    : makeIdempotencyKey("apply", email, displayRole, cover, bucket);
  const reference = generateReference("APP");

  let saved = false;
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      let cvPath = null;
      if (attachment && decodedCv) {
        cvPath = `${Date.now()}-${reference}-${attachment.filename}`;
        const { error: upErr } = await supabase.storage
          .from("applications")
          .upload(cvPath, decodedCv, { contentType: "application/octet-stream", upsert: false });
        if (upErr) {
          console.error("[apply] cv upload error", upErr.message);
          cvPath = null;
        }
      }
      const { error: dbErr } = await applications.insert({
        name,
        email,
        role: displayRole,
        cover,
        cv_filename: attachment?.filename ?? null,
        cv_path: cvPath,
        reference,
        status: "new",
      });
      if (dbErr) console.error("[apply] db error", dbErr.message);
      else saved = true;
    } catch (err) {
      console.error("[apply] supabase error", err?.message ?? err);
    }
  }

  const vars = {
    user_name: name,
    user_email: email,
    job_title: displayRole,
    application_reference: reference,
    message_body: cover,
    support_email: to,
    action_url: `${siteUrl}/admin/applications`,
  };

  const hrAlert = await sendTemplatedEmail({
    templateKey: "application_admin_alert",
    to,
    from,
    replyTo: email,
    reference,
    idempotencyKey: `${idempBase}:hr`,
    attachments: attachment ? [attachment] : undefined,
    variables: vars,
  });

  const confirm = await sendTemplatedEmail({
    templateKey: "application_confirmation",
    to: email,
    from,
    reference,
    idempotencyKey: `${idempBase}:confirm`,
    variables: { ...vars, action_url: `${siteUrl}/about` },
  }).catch(() => ({ ok: false, status: "failed" }));

  await createNotification({
    targetRole: "hr",
    type: "application",
    title: `New application: ${displayRole}`,
    body: `${reference} from ${name} (${email})`,
    link: "/admin/applications",
    dedupeKey: `apply-${idempBase}`,
  });

  if (!hrAlert.ok && !saved && hrAlert.status !== "skipped_unconfigured") {
    return res.status(500).json({ error: "Could not submit your application. Please email us directly." });
  }

  return res.status(200).json({
    ok: true,
    reference,
    emailStatus: hrAlert.status,
    confirmationStatus: confirm.status,
    saved,
  });
}

export const config = { api: { bodyParser: { sizeLimit: "5mb" } } };
