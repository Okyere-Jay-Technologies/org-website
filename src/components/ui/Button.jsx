import Link from "next/link";
import Icon from "./Icon";

const isExternal = (href) => /^(https?:|mailto:|tel:)/.test(href);

/**
 * Button or link styled as a button.
 * variant: "primary" | "secondary" | "ghost"; size: "md" | "lg".
 */
export default function Button({
  href,
  children,
  variant = "primary",
  size = "md",
  icon = "arrowRight",
  className = "",
  ...rest
}) {
  const classes = `ojt-btn ojt-btn--${variant} ojt-btn--${size} ${className}`.trim();
  const content = (
    <>
      <span>{children}</span>
      {icon && <Icon name={icon} size={18} className="ojt-btn__icon" />}
    </>
  );

  if (!href) {
    return (
      <button type="button" className={classes} {...rest}>
        {content}
      </button>
    );
  }
  if (isExternal(href)) {
    return (
      <a href={href} className={classes} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...rest}>
      {content}
    </Link>
  );
}
