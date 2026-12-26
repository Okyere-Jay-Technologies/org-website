import ContactSection from "@/components/sections/ContactSection";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { pageProps } from "@/lib/content";

export default function ContactPage() {
  const { site } = useSiteData();
  return (
    <>
      <Seo title="Contact" path="/contact" description={`Book a free intro call or send ${site.name} a message about your project.`} />
      <ContactSection site={site} />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
