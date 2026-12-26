import { useEffect, useId, useRef, useState } from "react";

/**
 * Cal.com calendar inline, ported from johnokyere.xyz (components/sections/cal-booking-modal.tsx).
 * Uses Cal.com's official embed.js loader, follows the site's light/dark theme, and loads only
 * once the calendar is near the screen and the browser is idle.
 */
const CAL_PATH = /^[a-z0-9_-]+(\/[a-z0-9_-]+)?$/i;

export const calUrlFor = (calLink) => (CAL_PATH.test(calLink ?? "") ? `https://cal.com/${calLink}` : null);

/** "johnokyere/15m" -> "15 min" */
export function callLength(calLink) {
  const match = /\/(\d{1,3})m(?:in)?\/?$/.exec(calLink ?? "");
  return match ? `${match[1]} min` : null;
}

/** Cal.com's official loader snippet: queues calls until embed.js has loaded. */
function ensureCal() {
  const w = window;
  if (!w.Cal) {
    const push = (api, args) => api.q.push(args);
    const cal = function calLoader(...args) {
      const self = w.Cal;
      if (!self.loaded) {
        self.ns = {};
        self.q = self.q || [];
        const script = document.createElement("script");
        script.src = "https://app.cal.com/embed/embed.js";
        script.async = true;
        document.head.appendChild(script);
        self.loaded = true;
      }
      if (args[0] === "init") {
        const api = Object.assign((...inner) => push(api, inner), { q: [] });
        const namespace = args[1];
        if (typeof namespace === "string") {
          self.ns[namespace] = self.ns[namespace] || api;
          push(self.ns[namespace], args);
          push(self, ["initNamespace", namespace]);
        } else push(self, args);
        return;
      }
      push(self, args);
    };
    cal.q = [];
    cal.ns = {};
    w.Cal = cal;
  }
  return w.Cal;
}

const currentTheme = () =>
  typeof document !== "undefined" && document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export default function CalEmbed({ calLink, name, hideDetails = false, className = "" }) {
  const reactId = useId();
  const namespace = `cal${reactId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const wrapRef = useRef(null);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const valid = CAL_PATH.test(calLink ?? "");

  // Load once the calendar is near the screen and the browser is idle.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || active) return undefined;
    if (!("IntersectionObserver" in window)) {
      setActive(true);
      return undefined;
    }
    let idle = 0;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const go = () => setActive(true);
        if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(go, { timeout: 1500 });
        else timer = window.setTimeout(go, 200);
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [active]);

  useEffect(() => {
    if (!valid || !active) return undefined;
    const theme = currentTheme();
    const Cal = ensureCal();
    Cal("init", namespace, { origin: "https://cal.com" });
    const api = Cal.ns[namespace];
    api("inline", { elementOrSelector: `#${namespace}`, calLink, config: { layout: "month_view", theme } });
    // The page around the calendar already says what the call is; give the dates the room.
    api("ui", { theme, layout: "month_view", hideEventTypeDetails: hideDetails });
    api("on", { action: "linkReady", callback: () => setReady(true) });
    const fallback = window.setTimeout(() => setReady(true), 8000);

    // Follow the site's theme toggle.
    const observer = new MutationObserver(() => window.Cal?.ns[namespace]?.("ui", { theme: currentTheme() }));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.clearTimeout(fallback);
      observer.disconnect();
    };
  }, [calLink, namespace, hideDetails, active, valid]);

  if (!valid) return null;

  return (
    <div ref={wrapRef} className={`ojt-cal ${className}`.trim()}>
      {!ready && (
        <div className="ojt-cal__skeleton" aria-hidden="true">
          <div className="ojt-cal__skeleton-title" />
          <div className="ojt-cal__skeleton-grid">
            {Array.from({ length: 35 }, (_, i) => (
              <div key={i} />
            ))}
          </div>
        </div>
      )}
      <section id={namespace} aria-label={`Booking calendar for a call with ${name}`} className="ojt-cal__frame" />
    </div>
  );
}
