/**
 * Admin pop-up: a titled dialog with an × close button. Escape or a click on the dimmed
 * background also closes it. Focus moves into the dialog and returns to the opener on close,
 * and the page behind does not scroll.
 */
import { useEffect, useId, useRef } from "react";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";

export default function AdminModal({ title, onClose, children, size = "md", subtitle }) {
  const titleId = useId();
  const cardRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    lockScroll();
    const first = cardRef.current?.querySelector("input:not([type=hidden]), select, textarea, button:not(.ojt-cms-modal__close)");
    (first ?? cardRef.current)?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onCloseRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <div
      className="ojt-cms-modal"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div ref={cardRef} className={`ojt-cms-modal__card ojt-cms-modal__card--${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="ojt-cms-modal__head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p className="ojt-cms-muted">{subtitle}</p>}
          </div>
          <button type="button" className="ojt-cms-modal__close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
