/**
 * Newsletter pop-up. Shows once, after 25 seconds or when the visitor has read half the page,
 * and only after the cookie banner has been answered (never two pop-ups at once). Closing it
 * hides it for 30 days; subscribing hides it for good. Never on legal, booking or admin pages.
 * Escape, the x button and clicking outside all close it.
 */
import { useRouter } from "next/router";
import { useCallback, useEffect, useRef, useState } from "react";
import NewsletterForm, { NEWSLETTER_STORE_KEY } from "./NewsletterForm";
import { POPUP_DISMISS_DAYS, POPUP_SKIP_PATHS } from "@/lib/newsletterShared";

const CONSENT_KEY = "ojt-cookie-consent";

function shouldOffer(path) {
  if (POPUP_SKIP_PATHS.some((re) => re.test(path))) return false;
  try {
    if (!localStorage.getItem(CONSENT_KEY)) return false;
    const saved = JSON.parse(localStorage.getItem(NEWSLETTER_STORE_KEY) || "null");
    if (saved?.subscribed) return false;
    if (saved?.dismissedAt && Date.now() - saved.dismissedAt < POPUP_DISMISS_DAYS * 86_400_000) return false;
  } catch {
    return false;
  }
  return true;
}

export default function NewsletterPopup() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const cardRef = useRef(null);
  const lastFocus = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    try {
      const saved = JSON.parse(localStorage.getItem(NEWSLETTER_STORE_KEY) || "null");
      if (!saved?.subscribed) localStorage.setItem(NEWSLETTER_STORE_KEY, JSON.stringify({ dismissedAt: Date.now() }));
    } catch {
      // ignore
    }
    lastFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    if (open || !shouldOffer(router.asPath)) return;
    let fired = false;
    const show = () => {
      if (fired || !shouldOffer(window.location.pathname)) return;
      fired = true;
      lastFocus.current = document.activeElement;
      setOpen(true);
    };
    const timer = setTimeout(show, 25_000);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max > 0.5) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [router.asPath, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    cardRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  return (
    <div className="ojt-nl-pop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={cardRef} className="ojt-nl-pop__card" role="dialog" aria-modal="true" aria-labelledby="nl-pop-title" tabIndex={-1}>
        <button type="button" className="ojt-nl-pop__close" aria-label="Close" onClick={close}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        <p className="ojt-eyebrow">Newsletter</p>
        <h2 id="nl-pop-title" className="ojt-nl-pop__title">Stay in the loop</h2>
        <p className="ojt-nl-pop__text">Job openings, company news and practical insights on software, AI and cloud. About one email a month, no spam, unsubscribe anytime.</p>
        <NewsletterForm source="popup" />
      </div>
    </div>
  );
}
