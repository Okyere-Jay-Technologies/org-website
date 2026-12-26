/**
 * POST /api/apply
 * Accepts a job application (name, email, role, cover note, optional CV).
 * CV is accepted as a base64-encoded string in JSON (max 3 MB decoded).
 * Rate-limited to 3 submissions per IP per 5 minutes.
 *
 * We keep file handling in JSON rather than multipart to avoid a dependency on
 * formidable or busboy. The browser encodes the file; we decode and forward it
 * as a Resend attachment.
 */
import { guardPost } from "@/lib/apiGuard";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rateLimit";
import { applications } from "@/lib/supabase/cms";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";
import { validateApply } from "@/lib/validation";

const limiter = rateLimit({ window: 5 * 60_000, max: 3 });

const MAX_CV_BYTES = 3 * 1024 * 1024; // 3 MB decoded

export default async function handler(req, res) {
  if (!guardPost(req, res, { maxBytes: 5 * 1024 * 1024 })) return;

  if (!limiter.check(req)) {
    return res.status(429).json({ error: "Too many applications from this connection. Please try again later." });
  }

  const result = validateApply(req.body);
  if (!result.ok) return res.status(422).json({ errors: result.errors });

  const turnstile = await verifyTurnstile(req.body["cf-turnstile-response"]);
  if (!turnstile.ok) {
    return res.status(422).json({ errors: { form: turnstile.error } });
  }

  const { name, email, role, cover } = result.fields;

  // Optional CV: base64-encoded string from the browser FileReader API.
  let attachment = null;
  let decodedCv = null;
  if (req.body.cv) {
    if (typeof req.body.cv !== "object" || !req.body.cv.name || !req.body.cv.data) {
      return res.status(422).json({ errors: { cv: "Invalid file data." } });
    }
    const decoded = Buffer.from(req.body.cv.data, "base64");
    if (decoded.byteLength > MAX_CV_BYTES) {
      return res.status(422).json({ errors: { cv: "CV must be 3 MB or smaller." } });
    }
    const ext = (req.body.cv.name ?? "").split(".").pop()?.toLowerCase();
    const allowedExts = ["pdf", "doc", "docx"];
    if (!allowedExts.includes(ext)) {
      return res.status(422).json({ errors: { cv: "CV must be a PDF, DOC or DOCX file." } });
    }
    decodedCv = decoded;
    attachment = { filename: req.body.cv.name, content: req.body.cv.data };
  }

  const from = process.env.EMAIL_FROM ?? "noreply@okyerejayconsult.tech";
  const to = process.env.CAREERS_TO ?? "jobs@okyerejayconsult.tech";
  const siteName = "OKYERE JAY TECHNOLOGIES";
  const displayRole = role || "General application";

  // Best-effort save to Supabase inbox & private CV bucket. Never blocks email delivery.
  let saved = false;
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      let cvPath = null;
      if (attachment && decodedCv) {
        const safeName = attachment.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
        cvPath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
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
        status: "new",
      });
      if (dbErr) console.error("[apply] db error", dbErr.message);
      else saved = true;
    } catch (err) {
      console.error("[apply] supabase error", err?.message ?? err);
    }
  }
  const text = [
    `New job application`,
    ``,
    `Name:  ${name}`,
    `Email: ${email}`,
    `Role:  ${displayRole}`,
    ``,
    `Cover note:`,
    cover,
    attachment ? `\nCV attached: ${attachment.filename}` : "",
  ]
    .join("\n")
    .trim();

  const send = await sendEmail({
    from,
    to,
    subject: `Application: ${displayRole} – ${name}`,
    text,
    replyTo: email,
    ...(attachment ? { attachments: [attachment] } : {}),
  });

  if (!send.ok && !saved) {
    console.error("[apply] send error", send.error);
    return res.status(500).json({ error: "Could not submit your application. Please email us directly." });
  }

  // Ack the applicant.
  await sendEmail({
    from,
    to: email,
    subject: `Application received – ${siteName}`,
    text: `Hi ${name},\n\nThank you for your application${role ? ` for the ${role} role` : ""}. We have received it and will be in touch.\n\n– ${siteName}\n${to}`,
  }).catch(() => null);

  return res.status(200).json({ ok: true });
}

export const config = { api: { bodyParser: { sizeLimit: "5mb" } } };
