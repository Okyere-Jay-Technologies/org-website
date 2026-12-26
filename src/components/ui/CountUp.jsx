import { useEffect, useRef, useState } from "react";

// prefix (e.g. "$"), the number (with optional thousands commas and decimals), suffix (e.g. "+", "%").
const PATTERN = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/;

/**
 * Counts a figure up from zero when it scrolls into view.
 * - Server HTML and no-JS visitors get the final value, so content and SEO never depend on motion.
 * - Skipped for prefers-reduced-motion, non-numeric values and year-like numbers ("2015").
 * - Screen readers always get the final value; the animated digits are aria-hidden.
 */
export default function CountUp({ value, duration = 1400, className = "" }) {
  const text = String(value ?? "");
  const ref = useRef(null);
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const node = ref.current;
    const match = text.match(PATTERN);
    if (!node || !match) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    if (!("IntersectionObserver" in window)) return undefined;

    const [, prefix, digits, suffix] = match;
    const target = Number.parseFloat(digits.replace(/,/g, ""));
    const looksLikeYear = /^\d{4}$/.test(digits) && target >= 1900 && target <= 2100;
    if (!Number.isFinite(target) || target === 0 || looksLikeYear) return undefined;

    const decimals = (digits.split(".")[1] ?? "").length;
    const grouped = digits.includes(",");
    const format = (n) => {
      const fixed = n.toFixed(decimals);
      const body = grouped
        ? Number(fixed).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : fixed;
      return `${prefix}${body}${suffix}`;
    };

    let frame = 0;
    setDisplay(format(0));
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - (1 - t) ** 3; // ease-out cubic
          setDisplay(t < 1 ? format(target * eased) : text);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      setDisplay(text);
    };
  }, [text, duration]);

  return (
    <span ref={ref} className={`ojt-countup ${className}`.trim()}>
      <span aria-hidden="true">{display}</span>
      <span className="ojt-visually-hidden">{text}</span>
    </span>
  );
}
