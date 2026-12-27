import { useEffect, useRef } from "react";
import Image from "next/image";
import Badge from "./Badge";
import Icon from "./Icon";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";

/**
 * Accessible image viewer dialog.
 * - Focus moves into the dialog, is trapped there, and returns to the opener on close.
 * - Escape closes; Left and Right arrows (and the buttons) move between images.
 */
export default function Lightbox({ items, index, onClose, onNavigate, returnFocusTo }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const item = items[index];
  const count = items.length;

  useEffect(() => {
    lockScroll();
    closeRef.current?.focus();
    const opener = returnFocusTo?.current ?? null;
    return () => {
      unlockScroll();
      opener?.focus();
    };
  }, [returnFocusTo]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onNavigate((index + 1) % count);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        onNavigate((index - 1 + count) % count);
      } else if (event.key === "Tab") {
        const focusable = [...dialogRef.current.querySelectorAll("button")];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, count, onClose, onNavigate]);

  if (!item) return null;
  const captionId = `lightbox-caption-${item.id}`;

  return (
    <div className="ojt-lightbox" role="presentation" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="ojt-lightbox__dialog" role="dialog" aria-modal="true" aria-labelledby={captionId} ref={dialogRef}>
        <button ref={closeRef} type="button" className="ojt-lightbox__close" aria-label="Close viewer" onClick={onClose}>
          <Icon name="close" />
        </button>
        <figure className="ojt-lightbox__figure">
          <div className="ojt-lightbox__media">
            <Image
              key={item.image.src}
              src={item.image.src}
              unoptimized={item.image.unoptimized}
              width={item.image.width}
              height={item.image.height}
              alt={item.image.alt}
              sizes="(min-width: 1100px) 900px, 100vw"
            />
          </div>
          <figcaption id={captionId} className="ojt-lightbox__caption">
            {item.placeholder && <Badge tone="placeholder">Placeholder image</Badge>}
            <span>{item.caption}</span>
            <span className="ojt-lightbox__count" aria-live="polite">
              {index + 1} of {count}
            </span>
          </figcaption>
        </figure>
        {count > 1 && (
          <>
            <button
              type="button"
              className="ojt-lightbox__nav ojt-lightbox__nav--prev"
              aria-label="Previous image"
              onClick={() => onNavigate((index - 1 + count) % count)}
            >
              <Icon name="arrowRight" />
            </button>
            <button
              type="button"
              className="ojt-lightbox__nav ojt-lightbox__nav--next"
              aria-label="Next image"
              onClick={() => onNavigate((index + 1) % count)}
            >
              <Icon name="arrowRight" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
