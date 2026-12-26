/**
 * Cloudflare Turnstile CAPTCHA widget.
 * Renders nothing in development when NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set.
 * The widget calls onSuccess(token) when it completes.
 * Pass the token as "cf-turnstile-response" in your form body.
 *
 * API validation is in src/lib/turnstile.js (server-side).
 */
import Script from "next/script";
import { useCallback, useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function Turnstile({ onSuccess, onError }) {
  const ref = useRef(null);
  const widgetId = useRef(null);

  const render = useCallback(() => {
    if (!window.turnstile || !ref.current || widgetId.current !== null || !SITE_KEY) return;
    widgetId.current = window.turnstile.render(ref.current, {
      sitekey: SITE_KEY,
      callback: onSuccess,
      "error-callback": onError,
      theme: "auto",
    });
  }, [onSuccess, onError]);

  useEffect(() => {
    if (window.turnstile) render();
  }, [render]);

  if (!SITE_KEY) return null;

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="lazyOnload"
        onLoad={render}
      />
      <div ref={ref} className="ojt-turnstile" />
    </>
  );
}
