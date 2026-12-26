/**
 * Cookie consent banner.
 * - On first visit: banner appears at the bottom of the screen.
 * - Accept all: fires GA4 script (if NEXT_PUBLIC_GA_ID is set) and saves preference.
 * - Accept necessary only: saves preference, GA4 is never loaded.
 * - Preference is stored in localStorage; banner does not appear again.
 *
 * GA4 is a no-op if NEXT_PUBLIC_GA_ID is not set (safe to leave blank in development).
 */
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

const KEY = "ojt-cookie-consent";
const ACCEPTED = "accepted";
const DECLINED = "declined";

function loadGA(id) {
  if (typeof window === "undefined" || !id) return;
  if (window.__GA_LOADED__) return;
  window.__GA_LOADED__ = true;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", id, { anonymize_ip: true });
}

export default function CookieConsent() {
  const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
  const [visible, setVisible] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const bannerRef = useRef(null);

  // Publish the banner's live height so floating buttons (WhatsApp, back to top) sit above it.
  useEffect(() => {
    const root = document.documentElement;
    const node = bannerRef.current;
    if (!visible || !node) {
      root.style.setProperty("--ojt-cookie-offset", "0px");
      return undefined;
    }
    const update = () => root.style.setProperty("--ojt-cookie-offset", `${node.offsetHeight}px`);
    update();
    const observer = "ResizeObserver" in window ? new ResizeObserver(update) : null;
    observer?.observe(node);
    window.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
      root.style.setProperty("--ojt-cookie-offset", "0px");
    };
  }, [visible]);

  useEffect(() => {
    const stored = localStorage.getItem(KEY);
    if (!stored) {
      setVisible(true);
    } else if (stored === ACCEPTED) {
      setAccepted(true);
      loadGA(GA_ID);
    }
  }, [GA_ID]);

  function accept() {
    localStorage.setItem(KEY, ACCEPTED);
    setVisible(false);
    setAccepted(true);
    loadGA(GA_ID);
  }

  function decline() {
    localStorage.setItem(KEY, DECLINED);
    setVisible(false);
  }

  return (
    <>
      {/* Load the GA4 script tag once consent is confirmed */}
      {accepted && GA_ID && (
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        />
      )}

      {visible && (
        <div ref={bannerRef} className="ojt-cookie" role="dialog" aria-label="Cookie preferences" aria-live="polite">
          <p className="ojt-cookie__text">
            We use cookies to understand how visitors use this site. Analytics are only loaded if you accept them.{" "}
            <Link href="/privacy">Privacy Policy</Link>
          </p>
          <div className="ojt-cookie__actions">
            <button className="ojt-cookie__decline" onClick={decline}>
              Necessary only
            </button>
            <button className="ojt-cookie__accept" onClick={accept}>
              Accept analytics
            </button>
          </div>
        </div>
      )}
    </>
  );
}
