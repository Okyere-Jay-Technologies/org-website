import { useCallback, useEffect, useRef, useState } from "react";
import CalEmbed from "@/components/ui/CalEmbed";
import Icon from "@/components/ui/Icon";

/**
 * Cal.com booking, styled after the johnokyere.xyz booking modal: a window with a title bar,
 * a loading state, and the scheduler filling the window.
 *
 * The calendar (Cal.com embed.js) loads only when the visitor opens the window. Cal.com emails the invite; the webhook copies bookings into the admin dashboard.
 */
const CAL_LINK = /^[a-z0-9_-]+(\/[a-z0-9_-]+)?$/i;

export const bookingReady = (booking) => Boolean(booking?.enabled && CAL_LINK.test(booking.calLink ?? ""));

/** The window: title bar + scheduler. `onClose` adds a close button (used by the modal). */
export function BookingWindow({ booking, onClose, titleId }) {
  return (
    <div className="ojt-calwin">
      <div className="ojt-calwin__bar">
        <span className="ojt-calwin__dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="ojt-calwin__sep" aria-hidden="true" />
        <span className="ojt-calwin__live" aria-hidden="true" />
        <span id={titleId} className="ojt-calwin__label">
          Schedule a call <span className="ojt-calwin__path">· cal.com/{booking.calLink}</span>
        </span>
        {onClose ? (
          <button type="button" className="ojt-calwin__close" onClick={onClose} aria-label="Close booking window">
            <Icon name="close" size={14} />
          </button>
        ) : (
          <a className="ojt-calwin__open" href={`https://cal.com/${booking.calLink}`} target="_blank" rel="noopener noreferrer" aria-label="Open the scheduler on cal.com (new tab)">
            <Icon name="arrowUpRight" size={14} />
          </a>
        )}
      </div>
      <div className="ojt-calwin__body">
        <CalEmbed calLink={booking.calLink} name="OKYERE JAY TECHNOLOGIES" className="ojt-calwin__cal" />
      </div>
    </div>
  );
}

/**
 * Button that opens the booking window as a modal dialog.
 * `children` is the button content; `className` styles the button.
 */
export function BookingModal({ booking, className = "ojt-btn ojt-btn--primary ojt-btn--md", children }) {
  const dialogRef = useRef(null);
  const [open, setOpen] = useState(false);

  const close = useCallback(() => dialogRef.current?.close(), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const onClose = () => {
      setOpen(false);
      document.documentElement.classList.remove("ojt-scroll-locked");
    };
    // Clicking the backdrop (the dialog element itself, outside the window) closes it.
    const onClick = (event) => {
      if (event.target === dialog) dialog.close();
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("click", onClick);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("click", onClick);
    };
  }, []);

  if (!bookingReady(booking)) return null;

  function show() {
    setOpen(true);
    document.documentElement.classList.add("ojt-scroll-locked");
    dialogRef.current?.showModal();
  }

  return (
    <>
      <button type="button" className={className} onClick={show} aria-haspopup="dialog">
        {children}
      </button>
      <dialog ref={dialogRef} className="ojt-calmodal" aria-labelledby="ojt-calmodal-title">
        {open && <BookingWindow booking={booking} onClose={close} titleId="ojt-calmodal-title" />}
      </dialog>
    </>
  );
}
