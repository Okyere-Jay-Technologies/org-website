import Button from "@/components/ui/Button";
import ProjectCard from "@/components/ui/ProjectCard";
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
              <ProjectCard project={project} serviceTitle={serviceTitle(project.service)} />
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
