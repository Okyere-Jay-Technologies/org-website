/**
 * Signs an admin out after a period without activity, shared across tabs.
 *
 * Activity (pointer, key, wheel, touch, scroll) in any admin tab is written to localStorage, so a
 * user working in one tab is not signed out by another idle one. `secondsLeft` becomes a number in
 * the final warning period so the layout can offer "Stay signed in"; otherwise it is null.
 *
 * The server enforces the same 30 minutes on its own (adminSession.js), so this is the friendly
 * half: while the user is active it sends a heartbeat at most every HEARTBEAT_MS, which keeps the
 * server session alive during long edits, and it signs out as soon as the server says the session
 * ended (revoked elsewhere, expired). Signing out in one tab signs out every open admin tab.
 * onTimeout receives "idle" or "expired".
 */
import { useCallback, useEffect, useRef, useState } from "react";

export const IDLE_KEY = "ojt-admin-last-active";
export const SIGNED_OUT_KEY = "ojt-admin-signed-out";
export const HEARTBEAT_MS = 4 * 60_000;
const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];

/** Tells the other open admin tabs that this browser signed out. */
export function broadcastSignOut() {
  try {
    window.localStorage.setItem(SIGNED_OUT_KEY, String(Date.now()));
    window.localStorage.removeItem(IDLE_KEY);
  } catch {
    // Storage unavailable: the other tabs find out at their next heartbeat or page load.
  }
}

export function useIdleSignOut({ timeoutMs = 30 * 60_000, warnMs = 2 * 60_000, onTimeout } = {}) {
  const [secondsLeft, setSecondsLeft] = useState(null);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;
  const markActive = useRef(() => {});

  useEffect(() => {
    let last = Date.now();
    let lastWrite = 0;
    let lastBeat = Date.now();
    let beating = false;
    let done = false;

    const finish = (reason) => {
      if (done) return;
      done = true;
      setSecondsLeft(null);
      onTimeoutRef.current?.(reason);
    };
    // Records activity on the server. A 401 means the session is already over.
    const heartbeat = async () => {
      if (beating || done) return;
      beating = true;
      lastBeat = Date.now();
      try {
        const res = await fetch("/api/auth/session", { method: "POST", signal: AbortSignal.timeout(10_000) });
        if (res.status === 401) finish("expired");
      } catch {
        // Offline or slow: try again with the next activity.
      } finally {
        beating = false;
      }
    };

    const save = (t) => {
      last = t;
      lastWrite = t;
      try {
        window.localStorage.setItem(IDLE_KEY, String(t));
      } catch {
        // Storage unavailable (private mode): this tab still times out on its own activity.
      }
    };
    const latest = () => {
      let stored = 0;
      try {
        stored = Number(window.localStorage.getItem(IDLE_KEY)) || 0;
      } catch {
        stored = 0;
      }
      return Math.max(last, stored);
    };
    // Throttled: at most one storage write every 5 seconds.
    const onActivity = () => {
      const now = Date.now();
      if (now - lastWrite > 5_000) save(now);
      else last = now;
      if (now - lastBeat > HEARTBEAT_MS) heartbeat();
    };
    const tick = () => {
      if (done) return;
      const left = latest() + timeoutMs - Date.now();
      if (left <= 0) {
        finish("idle");
        return;
      }
      setSecondsLeft(left <= warnMs ? Math.ceil(left / 1000) : null);
    };
    // Coming back to the tab: check the clock, and with the server whether the session still exists.
    const onVisible = () => {
      tick();
      if (document.visibilityState === "visible") heartbeat();
    };
    const onStorage = (event) => {
      if (event.key === SIGNED_OUT_KEY && event.newValue) finish("signed_out");
    };

    markActive.current = () => {
      save(Date.now());
      setSecondsLeft(null);
      heartbeat();
    };
    save(Date.now());
    for (const name of EVENTS) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(tick, 1_000);
    return () => {
      done = true;
      for (const name of EVENTS) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, [timeoutMs, warnMs]);

  const stayActive = useCallback(() => markActive.current(), []);
  return { secondsLeft, stayActive };
}
