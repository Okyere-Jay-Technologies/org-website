import { useRef, useState } from "react";
import Button from "./Button";
import Icon from "./Icon";
import Turnstile, { TURNSTILE_SITE_KEY } from "./Turnstile";

const INITIAL = { name: "", email: "", subject: "", message: "" };
const STATUS = { idle: "idle", loading: "loading", success: "success", error: "error" };

function Field({ id, label, error, children }) {
  return (
    <div className="ojt-field">
      <label htmlFor={id} className="ojt-field__label">
        {label}
      </label>
      {children}
      {error && (
        <span className="ojt-field__error" id={`${id}-error`} role="alert">
          <Icon name="alertCircle" size={14} /> {error}
        </span>
      )}
    </div>
  );
}

export default function ContactForm() {
  const [values, setValues] = useState(INITIAL);
  const [status, setStatus] = useState(STATUS.idle);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [token, setToken] = useState("");
  const turnstile = useRef(null);

  const set = (field) => (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));

  const ariaProps = (field) =>
    fieldErrors[field]
      ? { "aria-invalid": "true", "aria-describedby": `${field}-error` }
      : {};

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(STATUS.loading);
    setFieldErrors({});
    setServerError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Never leave the button spinning: give up after a minute (the server's own limit).
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({ ...values, "cf-turnstile-response": token }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(STATUS.success);
        setValues(INITIAL);
      } else if (res.status === 422) {
        setFieldErrors(data.errors ?? {});
        setStatus(STATUS.idle);
      } else {
        setServerError(data.error ?? "Something went wrong. Please try again.");
        setStatus(STATUS.error);
      }
    } catch (err) {
      setServerError(
        err?.name === "TimeoutError"
          ? "This is taking longer than expected. It may still have gone through: check your inbox for our confirmation before trying again."
          : "Could not reach the server. Please check your connection and try again."
      );
      setStatus(STATUS.error);
    } finally {
      turnstile.current?.reset();
    }
  }

  if (status === STATUS.success) {
    return (
      <div className="ojt-form-success" role="status">
        <span className="ojt-form-success__icon">
          <Icon name="check" size={28} />
        </span>
        <h3>Message received</h3>
        <p>Thank you. We will get back to you soon.</p>
      </div>
    );
  }

  const busy = status === STATUS.loading;

  return (
    <form className="ojt-contact-form" onSubmit={handleSubmit} noValidate>
      <Field id="name" label="Your name *" error={fieldErrors.name}>
        <input
          id="name"
          type="text"
          autoComplete="name"
          value={values.name}
          onChange={set("name")}
          disabled={busy}
          {...ariaProps("name")}
        />
      </Field>

      <Field id="email" label="Email address *" error={fieldErrors.email}>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={set("email")}
          disabled={busy}
          {...ariaProps("email")}
        />
      </Field>

      <Field id="subject" label="Subject" error={fieldErrors.subject}>
        <input
          id="subject"
          type="text"
          value={values.subject}
          onChange={set("subject")}
          disabled={busy}
          {...ariaProps("subject")}
        />
      </Field>

      <Field id="message" label="Message *" error={fieldErrors.message}>
        <textarea
          id="message"
          rows={6}
          value={values.message}
          onChange={set("message")}
          disabled={busy}
          {...ariaProps("message")}
        />
      </Field>

      {serverError && (
        <p className="ojt-form-error" role="alert">
          <Icon name="alertCircle" size={16} /> {serverError}
        </p>
      )}

      <Turnstile ref={turnstile} action="contact" onSuccess={setToken} onExpire={() => setToken("")} />
      {fieldErrors.form && (
        <p className="ojt-form-error" role="alert">
          <Icon name="alertCircle" size={16} /> {fieldErrors.form}
        </p>
      )}

      <Button type="submit" size="lg" disabled={busy || (Boolean(TURNSTILE_SITE_KEY) && !token)}>
        {busy ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
