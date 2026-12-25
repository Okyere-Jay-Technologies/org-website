import FeaturedServices from "@/components/home/FeaturedServices";
import Hero from "@/components/home/Hero";
import Industries from "@/components/home/Industries";
import Intro from "@/components/home/Intro";
import LatestInsights from "@/components/home/LatestInsights";
import SelectedProjects from "@/components/home/SelectedProjects";
import CapabilitiesGrid from "@/components/sections/CapabilitiesGrid";
import ProcessSection from "@/components/sections/ProcessSection";
import WhyUs from "@/components/sections/WhyUs";
import CTASection from "@/components/ui/CTASection";
import Seo, { organizationJsonLd } from "@/components/ui/Seo";

export default function Home() {
  return (
    <>
      <Seo path="/" jsonLd={organizationJsonLd()} />
      <Hero />
      <Intro />
      <CapabilitiesGrid />
      <FeaturedServices />
      <Industries />
      <WhyUs />
      <ProcessSection />
      <SelectedProjects />
      <LatestInsights />
      <CTASection />
    </>
  );
}
