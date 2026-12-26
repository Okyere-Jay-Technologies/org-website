import BrandIcon from "@/components/ui/BrandIcon";
import Icon from "@/components/ui/Icon";
import { socialLinks } from "@/data/site";

/**
 * Row of round social buttons. Renders nothing when no profile has a URL.
 * `name` personalises the accessible label ("John Okyere on LinkedIn"); `email` adds a mail button.
 */
export default function SocialLinks({ socials, name, email, size = "md", className = "" }) {
  const links = socialLinks(socials);
  if (links.length === 0 && !email) return null;
  const who = name ? `${name} on ` : "";
  return (
    <ul className={`ojt-socials ojt-socials--${size} ${className}`.trim()}>
      {email && (
        <li>
          <a href={`mailto:${email}`} className="ojt-socials__link ojt-socials__link--email" aria-label={`Email ${name ?? email}`}>
            <Icon name="mail" size={size === "sm" ? 16 : 18} />
          </a>
        </li>
      )}
      {links.map((link) => (
        <li key={link.key}>
          <a
            href={link.url}
            className={`ojt-socials__link ojt-socials__link--${link.key}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${who}${link.label} (opens in a new tab)`}
          >
            {link.key === "website" ? (
              <Icon name="globe" size={size === "sm" ? 16 : 18} />
            ) : (
              <BrandIcon name={link.key} size={size === "sm" ? 15 : 17} />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
