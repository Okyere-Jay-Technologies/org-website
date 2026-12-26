/**
 * Cloudflare Turnstile widget (explicit rendering).
 * Renders nothing when NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set (local development).
 *
 * - `action` names the form ("contact", "apply"); the server rejects tokens for another action.
 * - Tokens are single-use: call ref.current.reset() after every submit attempt, success or not.
 * - onSuccess(token) when solved; onExpire() when the token expires (about 5 minutes) or errors.
 * Server-side verification lives in src/lib/turnstile.js.
 */
import Script from "next/script";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const Turnstile = forwardRef(function Turnstile({ action, onSuccess, onExpire }, ref) {
  const el = useRef(null);
  const widgetId = useRef(null);
  const callbacks = useRef({ onSuccess, onExpire });
  callbacks.current = { onSuccess, onExpire };

  const render = useCallback(() => {
    if (!TURNSTILE_SITE_KEY || !window.turnstile || !el.current || widgetId.current !== null) return;
    widgetId.current = window.turnstile.render(el.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action,
      theme: "auto",
      size: "flexible",
      callback: (token) => callbacks.current.onSuccess?.(token),
      "expired-callback": () => callbacks.current.onExpire?.(),
      "error-callback": () => {
        callbacks.current.onExpire?.();
        return false; // let Turnstile show its own retry UI
      },
    });
  }, [action]);

  useImperativeHandle(ref, () => ({
    reset() {
      callbacks.current.onExpire?.();
      if (window.turnstile && widgetId.current !== null) window.turnstile.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    if (window.turnstile) render();
    return () => {
      if (window.turnstile && widgetId.current !== null) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [render]);

  if (!TURNSTILE_SITE_KEY) return null;

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} />
      <div ref={el} className="ojt-turnstile" />
    </>
  );
});

export default Turnstile;
