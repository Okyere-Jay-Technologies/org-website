import Image from "next/image";
import Badge from "@/components/ui/Badge";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { image } from "@/data/images";
import { hasRealProjects, projects } from "@/data/projects";
import { serviceBySlug } from "@/data/services";

export default function SelectedProjects() {
  return (
    <section className="ojt-section ojt-projects" id="projects" aria-labelledby="projects-title">
      <div className="ojt-container">
        <SectionHeading
          id="projects-title"
          eyebrow="Projects"
          title="Selected projects"
          lead={
            hasRealProjects
              ? "A selection of work we have delivered for our clients."
              : "Our project case studies are being prepared. Until they are published, these samples show the kind of engagements we take on."
          }
        />
        <ul className="ojt-projects__grid">
          {projects.slice(0, 4).map((project, index) => {
            const picture = image(project.image);
            const service = serviceBySlug(project.service);
            return (
              <Reveal as="li" key={project.slug} delay={(index % 2) * 90}>
                <article className="ojt-project" aria-labelledby={`project-${project.slug}`}>
                  <div className="ojt-project__media">
                    <Image
                      src={picture.src}
                      width={picture.width}
                      height={picture.height}
                      alt={picture.alt}
                      sizes="(min-width: 768px) 50vw, 100vw"
                    />
                    {project.sample && <Badge tone="sample" className="ojt-project__badge" />}
                  </div>
                  <p className="ojt-project__category">{service?.title}</p>
                  <h3 id={`project-${project.slug}`} className="ojt-project__title">
                    {project.title}
                  </h3>
                  <p className="ojt-project__text">{project.summary}</p>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
