import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import ProjectCard from "@/components/ui/ProjectCard";
import Reveal from "@/components/ui/Reveal";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getProjects, getServices, pageProps } from "@/lib/content";

export default function ProjectsPage({ projects, serviceTitles }) {
  const { site } = useSiteData();
  const samples = projects.some((project) => project.sample);

  return (
    <>
      <Seo title="Projects" path="/projects" description={`Projects and engagements delivered by ${site.name}.`} />
      <PageHero
        eyebrow="Projects"
        title="Our work"
        lead="Engagements across data, software, cloud, security and connected systems, shaped around each client's goals."
      >
        {samples && (
          <p className="ojt-notice">
            <Badge tone="sample">Sample projects</Badge> Our case studies are being prepared. Until they are published,
            these samples show the kind of engagements we take on.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-label="Projects">
        <div className="ojt-container">
          <ul className="ojt-projects__grid">
            {projects.map((project, index) => (
              <Reveal as="li" key={project.slug} delay={(index % 2) * 90}>
                <ProjectCard project={project} serviceTitle={serviceTitles[project.service] ?? ""} headingLevel={2} />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <CTASection title="Have a project in mind?" />
    </>
  );
}

export async function getStaticProps() {
  const [projects, services] = await Promise.all([getProjects(), getServices()]);
  const serviceTitles = Object.fromEntries(services.map((service) => [service.slug, service.title]));
  return pageProps({ projects, serviceTitles });
}
