/**
 * /newsletter: sign up, or finish a confirm / unsubscribe link from an email.
 * Links only show a button here; the change happens on POST (link scanners do not trigger it).
 */
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import NewsletterForm from "@/components/ui/NewsletterForm";
import PageHero from "@/components/ui/PageHero";
import Seo from "@/components/ui/Seo";
import { pageProps } from "@/lib/content";

const COPY = {
  confirm: { title: "Confirm your subscription", text: "One click and you're in. We'll email you about the topics you chose.", button: "Confirm my subscription" },
  unsubscribe: { title: "Unsubscribe", text: "Sorry to see you go. Click below and you won't receive any more emails from us.", button: "Unsubscribe me" },
};

export default function NewsletterPage() {
  const router = useRouter();
  const [link, setLink] = useState(null);
  const [state, setState] = useState({ status: "idle", message: "" });

  useEffect(() => {
    if (!router.isReady) return;
    const q = (k) => (typeof router.query[k] === "string" ? router.query[k] : "");
    if (COPY[q("action")]) setLink({ action: q("action"), id: q("id"), exp: q("exp"), sig: q("sig") });
  }, [router.isReady, router.query]);

  async function act() {
    setState({ status: "sending", message: "" });
    const res = await fetch("/api/newsletter/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(link),
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    setState(res?.ok ? { status: "done", message: json.message } : { status: "error", message: json.error || "Something went wrong. Please try again." });
  }

  const copy = link ? COPY[link.action] : null;
  return (
    <>
      <Seo title={copy ? copy.title : "Newsletter"} path="/newsletter" description="Job openings, company news and insights from OKYERE JAY TECHNOLOGIES by email. About one email a month." noindex={Boolean(copy)} />
      <PageHero eyebrow="Newsletter" title={copy ? copy.title : "Job openings, news and insights by email"} lead={copy ? copy.text : "About one email a month. Choose your topics; unsubscribe anytime with one click."} />
      <section className="ojt-section">
        <div className="ojt-container ojt-newsletter-page">
          {copy ? (
            state.status === "done" ? (
              <p className="ojt-newsletter__done" role="status">{state.message}</p>
            ) : (
              <div className="ojt-newsletter-act">
                <button type="button" className="ojt-btn ojt-btn--primary" onClick={act} disabled={state.status === "sending"}>
                  {state.status === "sending" ? "Please wait…" : copy.button}
                </button>
                <p className="ojt-newsletter__msg" role="alert" aria-live="polite">{state.status === "error" ? state.message : ""}</p>
              </div>
            )
          ) : (
            <NewsletterForm source="page" />
          )}
        </div>
      </section>
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
