import Image from "next/image";
import Link from "next/link";
import Badge from "./Badge";

export const projectHref = (slug) => `/projects/${slug}`;

/**
 * Project summary card. The title link covers the whole card, so the card is
 * a single target and screen readers hear one link (the project title).
 * Pass `serviceTitle` to show the service as the category line.
 */
export default function ProjectCard({ project, serviceTitle = "", headingLevel = 3, sizes = "(min-width: 768px) 50vw, 100vw" }) {
  const Heading = `h${headingLevel}`;
  return (
    <article className="ojt-project" aria-labelledby={`project-${project.slug}`}>
      <div className="ojt-project__media">
        <Image
          src={project.image.src}
          unoptimized={project.image.unoptimized}
          width={project.image.width}
          height={project.image.height}
          alt={project.image.alt}
          sizes={sizes}
        />
        {project.sample && <Badge tone="sample" className="ojt-project__badge" />}
      </div>
      {serviceTitle && <p className="ojt-project__category">{serviceTitle}</p>}
      <Heading id={`project-${project.slug}`} className="ojt-project__title">
        <Link href={projectHref(project.slug)} className="ojt-project__link">
          {project.title}
        </Link>
      </Heading>
      <p className="ojt-project__text">{project.summary}</p>
    </article>
  );
}
