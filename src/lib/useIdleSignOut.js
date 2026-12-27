/**
 * Signs an admin out after a period without activity, shared across tabs.
 *
 * Activity (pointer, key, wheel, touch, scroll) in any admin tab is written to localStorage, so a
 * user working in one tab is not signed out by another idle one. `secondsLeft` becomes a number in
 * the final warning period so the layout can offer "Stay signed in"; otherwise it is null.
 */
import { useCallback, useEffect, useRef, useState } from "react";

export const IDLE_KEY = "ojt-admin-last-active";
const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];

export function useIdleSignOut({ timeoutMs = 30 * 60_000, warnMs = 2 * 60_000, onTimeout } = {}) {
  const [secondsLeft, setSecondsLeft] = useState(null);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;
  const markActive = useRef(() => {});

  useEffect(() => {
    let last = Date.now();
    let lastWrite = 0;
    let done = false;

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
    };
    const tick = () => {
      if (done) return;
      const left = latest() + timeoutMs - Date.now();
      if (left <= 0) {
        done = true;
        setSecondsLeft(null);
        onTimeoutRef.current?.();
        return;
      }
      setSecondsLeft(left <= warnMs ? Math.ceil(left / 1000) : null);
    };

    markActive.current = () => {
      save(Date.now());
      setSecondsLeft(null);
    };
    save(Date.now());
    for (const name of EVENTS) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", tick);
    const timer = window.setInterval(tick, 1_000);
    return () => {
      done = true;
      for (const name of EVENTS) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", tick);
      window.clearInterval(timer);
    };
  }, [timeoutMs, warnMs]);

  const stayActive = useCallback(() => markActive.current(), []);
  return { secondsLeft, stayActive };
}
