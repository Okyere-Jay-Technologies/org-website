/**
 * Newsletter sign-up: email, optional name, topics and an explicit consent tick (GDPR-style).
 * Double opt-in: the API emails a confirmation link. `compact` hides the name and topics (footer).
 * A hidden "company" field catches bots.
 */
import Link from "next/link";
import { useId, useState } from "react";
import { CONSENT_TEXT, NEWSLETTER_TOPICS, TOPIC_KEYS, cleanSubscribe } from "@/lib/newsletterShared";

export const NEWSLETTER_STORE_KEY = "ojt-newsletter";

export default function NewsletterForm({ compact = false, source = "website", onDone, autoFocus = false }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [topics, setTopics] = useState(TOPIC_KEYS);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState({ status: "idle", message: "" });

  const toggle = (key) => setTopics((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]));

  async function submit(event) {
    event.preventDefault();
    const honeypot = event.currentTarget.elements.namedItem("company")?.value ?? "";
    const check = cleanSubscribe({ email, name, topics, consent });
    if (check.error) return setState({ status: "error", message: check.error });
    setState({ status: "sending", message: "" });
    const res = await fetch("/api/newsletter/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, topics, consent, source, company: honeypot }),
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) return setState({ status: "error", message: json.error || "Something went wrong. Please try again." });
    try {
      localStorage.setItem(NEWSLETTER_STORE_KEY, JSON.stringify({ subscribed: true, at: Date.now() }));
    } catch {
      // Private mode: the pop-up may show again later; nothing else depends on it.
    }
    setState({ status: "done", message: json.message });
    onDone?.();
  }

  const submitButton = (
    <button type="submit" className="ojt-btn ojt-btn--primary" disabled={state.status === "sending"}>
      {state.status === "sending" ? "Subscribing…" : "Subscribe"}
    </button>
  );

  if (state.status === "done") {
    return (
      <p className="ojt-newsletter__done" role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form className={`ojt-newsletter${compact ? " ojt-newsletter--compact" : ""}`} onSubmit={submit} noValidate>
      <div className="ojt-newsletter__row">
        <label htmlFor={`${id}-email`} className="ojt-visually-hidden">Email address</label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          required
          placeholder="Your email address…"
          value={email}
          autoFocus={autoFocus}
          onChange={(e) => setEmail(e.target.value)}
        />
        {!compact && (
          <>
            <label htmlFor={`${id}-name`} className="ojt-visually-hidden">First name (optional)</label>
            <input id={`${id}-name`} name="name" autoComplete="given-name" placeholder="First name (optional)…" value={name} onChange={(e) => setName(e.target.value)} />
          </>
        )}
        {compact && submitButton}
      </div>
      {!compact && (
        <fieldset className="ojt-newsletter__topics">
          <legend>Send me</legend>
          {NEWSLETTER_TOPICS.map((t) => (
            <label key={t.key}>
              <input type="checkbox" checked={topics.includes(t.key)} onChange={() => toggle(t.key)} /> {t.label}
            </label>
          ))}
        </fieldset>
      )}
      <label className="ojt-newsletter__consent">
        <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
        <span>
          {CONSENT_TEXT} <Link href="/privacy#newsletter">Privacy policy</Link>
        </span>
      </label>
      {!compact && <div className="ojt-newsletter__submit">{submitButton}</div>}
      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" className="ojt-newsletter__hp">
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="ojt-newsletter__msg" role="alert" aria-live="polite">
        {state.status === "error" ? state.message : ""}
      </p>
    </form>
  );
}
