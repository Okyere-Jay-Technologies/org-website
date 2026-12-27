import Image from "next/image";
import PlaceholderTile from "./PlaceholderTile";

function LogoItem({ item }) {
  if (item.placeholder || !item.logo) {
    return <PlaceholderTile label={item.type === "client" ? "Client logo" : "Partner logo"} className="ojt-logos__tile" />;
  }
  const logo = (
    <Image
      src={item.logo.src}
      unoptimized={item.logo.unoptimized}
      width={item.logo.width}
      height={item.logo.height}
      alt={item.name}
      className="ojt-logos__img"
      sizes="160px"
    />
  );
  return item.url ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className="ojt-logos__link">
      {logo}
    </a>
  ) : (
    logo
  );
}

/**
 * Scrolling strip of client and partner logos. The list is rendered twice for a seamless
 * loop; the copy is hidden from assistive technology. With reduced motion it becomes a
 * static, wrapped row (see _motion.scss).
 */
export default function LogoMarquee({ items, label = "Clients and partners" }) {
  if (!items || items.length === 0) return null;
  return (
    <section className="ojt-logos" aria-label={label}>
      <p className="ojt-logos__heading" aria-hidden="true">
        {label}
      </p>
      <div className="ojt-logos__viewport">
        <ul className="ojt-logos__track">
          {[...items, ...items].map((item, index) => {
            const copy = index >= items.length;
            return (
              <li key={`${item.id}-${index}`} className="ojt-logos__item" aria-hidden={copy ? "true" : undefined}>
                {/* The duplicate is inert so its links are not focusable twice. */}
                {copy ? (
                  <span inert="">
                    <LogoItem item={item} />
                  </span>
                ) : (
                  <LogoItem item={item} />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
