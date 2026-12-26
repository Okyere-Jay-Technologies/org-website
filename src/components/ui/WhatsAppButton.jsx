import Icon from "./Icon";

/**
 * Floating WhatsApp click-to-chat button.
 * Hidden from screen readers (duplicates the phone number already on the page).
 * Uses the site.whatsapp number (international, no +).
 */
export default function WhatsAppButton({ number }) {
  if (!number) return null;
  return (
    <a
      href={`https://wa.me/${number}`}
      className="ojt-whatsapp"
      aria-hidden="true"
      tabIndex={-1}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon name="whatsapp" size={28} />
    </a>
  );
}
