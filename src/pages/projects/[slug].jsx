import Image from "next/image";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import Icon from "@/components/ui/Icon";
import PageHero from "@/components/ui/PageHero";
import ProjectCard, { projectHref } from "@/components/ui/ProjectCard";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { serviceHref } from "@/data/navigation";
import { getProject, getProjects, pageProps } from "@/lib/content";

/**
 * Project page. Sample projects carry a visible badge and are noindex,
 * so they never appear in search results as real work.
 */
export default function ProjectPage({ project }) {
  const service = project.serviceInfo;

  return (
    <>
      <Seo
        title={project.sample ? `${project.title} (sample)` : project.title}
        path={projectHref(project.slug)}
        description={project.summary}
        image={project.image.src}
        noindex={project.sample}
      />
      <PageHero
        eyebrow={service ? service.title : "Project"}
        title={project.title}
        lead={project.summary}
        crumbs={[{ label: "Projects", href: "/projects" }]}
      >
        {project.sample && (
          <p className="ojt-notice">
            <Badge tone="sample" /> This is a sample that shows the kind of engagement we take on. It does not describe a
            specific client.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-label="Project image">
        <div className="ojt-container">
          <div className="ojt-project-feature">
            <Image
              src={project.image.src}
              unoptimized={project.image.unoptimized}
              width={project.image.width}
              height={project.image.height}
              alt={project.image.alt}
              // Fetched first without a <link rel=preload>: a preload's size can differ from the one
              // the browser finally picks, which wastes a download and logs a console warning.
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1360px) 1280px, 100vw"
            />
          </div>
        </div>
      </section>

      <section className="ojt-section" aria-labelledby="scope-title">
        <div className="ojt-container ojt-project-detail">
          <SectionHeading
            id="scope-title"
            eyebrow="Scope"
            title={project.sample ? "What an engagement like this involves" : "What we delivered"}
          />
          <div>
            <ol className="ojt-project-scope">
              {project.scope.map((item, index) => (
                <Reveal as="li" key={item} delay={(index % 3) * 70}>
                  <span className="ojt-project-scope__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {item}
                </Reveal>
              ))}
            </ol>
            {service && (
              <Link href={serviceHref(service.slug)} className="ojt-card ojt-project-service">
                <span className="ojt-capability__icon">
                  <Icon name={service.icon} size={24} />
                </span>
                <span>
                  <span className="ojt-project-service__label">Service</span>
                  <span className="ojt-project-service__title">{service.title}</span>
                </span>
                <Icon name="arrowRight" size={18} className="ojt-project-service__arrow" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {project.otherProjects.length > 0 && (
        <section className="ojt-section ojt-section--surface" aria-labelledby="more-projects-title">
          <div className="ojt-container">
            <SectionHeading id="more-projects-title" eyebrow="More work" title="Other projects" />
            <ul className="ojt-related">
              {project.otherProjects.map((other, index) => (
                <Reveal as="li" key={other.slug} delay={index * 80}>
                  <ProjectCard project={other} sizes="(min-width: 768px) 33vw, 100vw" />
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CTASection title="Planning a similar project?" />
    </>
  );
}

export async function getStaticPaths() {
  const projects = await getProjects();
  return { paths: projects.map((project) => ({ params: { slug: project.slug } })), fallback: "blocking" }; // pages added in the admin after a deploy render on first visit
}

export async function getStaticProps({ params }) {
  const project = await getProject(params.slug);
  if (!project) return { notFound: true, revalidate: 60 }; // a slug created later is found within a minute
  return pageProps({ project });
}
