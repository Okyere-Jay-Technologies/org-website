import { useRef, useState } from "react";
import Button from "./Button";
import Icon from "./Icon";
import Turnstile, { TURNSTILE_SITE_KEY } from "./Turnstile";

const INITIAL = { name: "", email: "", cover: "" };
const STATUS = { idle: "idle", loading: "loading", success: "success", error: "error" };

function Field({ id, label, error, children }) {
  return (
    <div className="ojt-field">
      <label htmlFor={id} className="ojt-field__label">{label}</label>
      {children}
      {error && (
        <span className="ojt-field__error" id={`${id}-error`} role="alert">
          <Icon name="alertCircle" size={14} /> {error}
        </span>
      )}
    </div>
  );
}

export default function ApplyForm({ role = "" }) {
  const [values, setValues] = useState({ ...INITIAL });
  const [cvFile, setCvFile] = useState(null);
  const [status, setStatus] = useState(STATUS.idle);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [token, setToken] = useState("");
  const turnstile = useRef(null);
  const fileRef = useRef(null);

  const set = (field) => (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));
  const ariaProps = (field) => fieldErrors[field] ? { "aria-invalid": "true", "aria-describedby": `${field}-error` } : {};

  function handleFile(e) {
    const file = e.target.files?.[0] ?? null;
    setCvFile(file);
    if (file && file.size > 3 * 1024 * 1024) {
      setFieldErrors((prev) => ({ ...prev, cv: "CV must be 3 MB or smaller." }));
    } else {
      setFieldErrors((prev) => { const { cv: _, ...rest } = prev; return rest; });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(STATUS.loading);
    setFieldErrors({});
    setServerError("");

    let cv = undefined;
    if (cvFile) {
      cv = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: cvFile.name, data: reader.result.split(",")[1] });
        reader.onerror = () => reject(new Error("Could not read file"));
        reader.readAsDataURL(cvFile);
      }).catch(() => null);
      if (!cv) {
        setServerError("Could not read the CV file. Please try again.");
        setStatus(STATUS.error);
        return;
      }
    }

    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Never leave the button spinning: give up after a minute (the server's own limit).
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({ ...values, role, cv, "cf-turnstile-response": token }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(STATUS.success);
        setValues(INITIAL);
        setCvFile(null);
        if (fileRef.current) fileRef.current.value = "";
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
        <span className="ojt-form-success__icon"><Icon name="check" size={28} /></span>
        <h3>Application received</h3>
        <p>Thank you. We will review your application and be in touch.</p>
      </div>
    );
  }

  const busy = status === STATUS.loading;

  return (
    <form className="ojt-contact-form" onSubmit={handleSubmit} noValidate>
      <Field id="apply-name" label="Your name *" error={fieldErrors.name}>
        <input id="apply-name" type="text" autoComplete="name" value={values.name} onChange={set("name")} disabled={busy} {...ariaProps("name")} />
      </Field>
      <Field id="apply-email" label="Email address *" error={fieldErrors.email}>
        <input id="apply-email" type="email" autoComplete="email" value={values.email} onChange={set("email")} disabled={busy} {...ariaProps("email")} />
      </Field>
      <Field id="apply-cover" label="Why do you want to work here? *" error={fieldErrors.cover}>
        <textarea id="apply-cover" rows={6} value={values.cover} onChange={set("cover")} disabled={busy} {...ariaProps("cover")} />
      </Field>
      <Field id="apply-cv" label="CV (PDF, DOC or DOCX, up to 3 MB)" error={fieldErrors.cv}>
        <input id="apply-cv" type="file" accept=".pdf,.doc,.docx" onChange={handleFile} ref={fileRef} disabled={busy} {...ariaProps("cv")} />
      </Field>
      {serverError && (
        <p className="ojt-form-error" role="alert">
          <Icon name="alertCircle" size={16} /> {serverError}
        </p>
      )}
      <Turnstile ref={turnstile} action="apply" onSuccess={setToken} onExpire={() => setToken("")} />
      {fieldErrors.form && (
        <p className="ojt-form-error" role="alert">
          <Icon name="alertCircle" size={16} /> {fieldErrors.form}
        </p>
      )}

      <Button type="submit" size="lg" disabled={busy || (Boolean(TURNSTILE_SITE_KEY) && !token)}>{busy ? "Submitting…" : "Submit application"}</Button>
    </form>
  );
}
