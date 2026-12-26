import Image from "next/image";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";

export default function SelectedProjects({ projects, services, moreHref = null }) {
  const hasReal = projects.some((project) => !project.sample);
  const serviceTitle = (slug) => services.find((service) => service.slug === slug)?.title ?? "";

  return (
    <section className="ojt-section ojt-projects" id="projects" aria-labelledby="projects-title">
      <div className="ojt-container">
        <SectionHeading
          id="projects-title"
          eyebrow="Projects"
          title="Selected projects"
          lead={
            hasReal
              ? "A selection of work we have delivered for our clients."
              : "Our project case studies are being prepared. Until they are published, these samples show the kind of engagements we take on."
          }
        />
        <ul className="ojt-projects__grid">
          {projects.slice(0, 4).map((project, index) => (
            <Reveal as="li" key={project.slug} delay={(index % 2) * 90}>
              <article className="ojt-project" aria-labelledby={`project-${project.slug}`}>
                <div className="ojt-project__media">
                  <Image
                    src={project.image.src}
                    width={project.image.width}
                    height={project.image.height}
                    alt={project.image.alt}
                    sizes="(min-width: 768px) 50vw, 100vw"
                  />
                  {project.sample && <Badge tone="sample" className="ojt-project__badge" />}
                </div>
                <p className="ojt-project__category">{serviceTitle(project.service)}</p>
                <h3 id={`project-${project.slug}`} className="ojt-project__title">
                  {project.title}
                </h3>
                <p className="ojt-project__text">{project.summary}</p>
              </article>
            </Reveal>
          ))}
        </ul>
        {moreHref && (
          <div className="ojt-section__more">
            <Button href={moreHref} variant="secondary">
              View all projects
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
