import Link from "next/link";
import Image from "next/image";
import Icon from "./Icon";

/**
 * Inner-page hero with breadcrumb, eyebrow, title, lead and an optional image.
 * `crumbs` is a list of { label, href }; the current page is appended automatically.
 */
export default function PageHero({ eyebrow, title, lead, crumbs = [], current, image, children }) {
  return (
    <section className="ojt-page-hero" aria-labelledby="page-title">
      <div className={`ojt-container ojt-page-hero__grid${image ? " has-image" : ""}`}>
        <div className="ojt-page-hero__copy">
          <nav aria-label="Breadcrumb" className="ojt-breadcrumb">
            <ol>
              <li>
                <Link href="/">Home</Link>
              </li>
              {crumbs.map((crumb) => (
                <li key={crumb.href}>
                  <Icon name="chevronDown" size={14} className="ojt-breadcrumb__sep" />
                  <Link href={crumb.href}>{crumb.label}</Link>
                </li>
              ))}
              <li aria-current="page">
                <Icon name="chevronDown" size={14} className="ojt-breadcrumb__sep" />
                <span>{current ?? title}</span>
              </li>
            </ol>
          </nav>
          {eyebrow && <p className="ojt-eyebrow">{eyebrow}</p>}
          <h1 id="page-title" className="ojt-page-hero__title">
            {title}
          </h1>
          {lead && <p className="ojt-page-hero__lead">{lead}</p>}
          {children}
        </div>
        {image && (
          <div className="ojt-page-hero__media">
            <Image
              src={image.src}
              unoptimized={image.unoptimized}
              width={image.width}
              height={image.height}
              alt={image.alt}
              // Fetched first without a <link rel=preload>: a preload's size can differ from the one
              // the browser finally picks, which wastes a download and logs a console warning.
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1100px) 480px, 100vw"
            />
          </div>
        )}
      </div>
    </section>
  );
}
