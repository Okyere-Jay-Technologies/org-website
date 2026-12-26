/**
 * Input validation for form submissions.
 * Returns { ok: true } or { ok: false, errors: { field: "message" } }.
 * Never throws.
 */

const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MAX_SUBJECT = 200;
const MAX_MESSAGE = 4000;
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateContact(body) {
  const errors = {};
  const name = str(body?.name);
  const email = str(body?.email);
  const subject = str(body?.subject);
  const message = str(body?.message);

  if (!name) errors.name = "Please enter your name.";
  else if (name.length > MAX_NAME) errors.name = `Name must be ${MAX_NAME} characters or fewer.`;

  if (!email) errors.email = "Please enter your email address.";
  else if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";
  else if (email.length > MAX_EMAIL) errors.email = "Email address is too long.";

  if (subject && subject.length > MAX_SUBJECT) errors.subject = `Subject must be ${MAX_SUBJECT} characters or fewer.`;

  if (!message) errors.message = "Please enter your message.";
  else if (message.length > MAX_MESSAGE) errors.message = `Message must be ${MAX_MESSAGE} characters or fewer.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, fields: { name, email, subject, message } };
}

export function validateApply(body) {
  const errors = {};
  const name = str(body?.name);
  const email = str(body?.email);
  const role = str(body?.role);
  const cover = str(body?.cover);

  if (!name) errors.name = "Please enter your name.";
  else if (name.length > MAX_NAME) errors.name = `Name must be ${MAX_NAME} characters or fewer.`;

  if (!email) errors.email = "Please enter your email address.";
  else if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";
  else if (email.length > MAX_EMAIL) errors.email = "Email address is too long.";

  if (role && role.length > MAX_SUBJECT) errors.role = `Role field is too long.`;

  if (!cover) errors.cover = "Please tell us why you want to work here.";
  else if (cover.length > MAX_MESSAGE) errors.cover = `Cover note must be ${MAX_MESSAGE} characters or fewer.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, fields: { name, email, role, cover } };
}
