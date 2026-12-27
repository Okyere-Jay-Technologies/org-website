import FeaturedServices from "@/components/home/FeaturedServices";
import Hero from "@/components/home/Hero";
import Industries from "@/components/home/Industries";
import Intro from "@/components/home/Intro";
import LatestInsights from "@/components/home/LatestInsights";
import SelectedProjects from "@/components/home/SelectedProjects";
import CompanyStrip from "@/components/home/CompanyStrip";
import GlobalReach from "@/components/home/GlobalReach";
import { useSiteData } from "@/components/layout/SiteData";
import CapabilitiesGrid from "@/components/sections/CapabilitiesGrid";
import ProcessSection from "@/components/sections/ProcessSection";
import WhyUs from "@/components/sections/WhyUs";
import CTASection from "@/components/ui/CTASection";
import LogoMarquee from "@/components/ui/LogoMarquee";
import Seo, { organizationJsonLd, websiteJsonLd } from "@/components/ui/Seo";
import { getIndustries, getPage, getPartners, getPosts, getProjects, getServices, pageProps } from "@/lib/content";

const FEATURED = ["ai-data-automation", "software-engineering", "digital-platforms", "cybersecurity"];

export default function Home({ company, services, featured, industries, projects, posts, partners }) {
  const { site } = useSiteData();
  return (
    <>
      <Seo path="/" jsonLd={[organizationJsonLd(site, services), websiteJsonLd(site)]} />
      <Hero domains={company.domains} image={company.images.hero} />
      <Intro image={company.images.intro} />
      <LogoMarquee items={partners} />
      <CapabilitiesGrid services={services} />
      <FeaturedServices services={featured} />
      <GlobalReach regions={site.regions} />
      <Industries industries={industries} moreHref="/industries" />
      <WhyUs reasons={company.reasons} image={company.images.whyUs} />
      <ProcessSection steps={company.process} />
      <SelectedProjects projects={projects} services={services} moreHref="/projects" />
      <LatestInsights posts={posts} moreHref="/blog" />
      <CompanyStrip />
      <CTASection />
    </>
  );
}

export async function getStaticProps() {
  const [company, services, industries, projects, posts, partners] = await Promise.all([
    getPage("company"),
    getServices(),
    getIndustries(),
    getProjects(),
    getPosts(),
    getPartners(),
  ]);
  const featured = FEATURED.map((slug) => services.find((service) => service.slug === slug)).filter(Boolean);
  return pageProps({ company, services, featured, industries, projects, posts, partners });
}
