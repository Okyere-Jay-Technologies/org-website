import ContactSection from "@/components/sections/ContactSection";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { pageProps } from "@/lib/content";

/** /book: the contact section opened on the booking tab. */
export default function BookPage() {
  const { site } = useSiteData();
  return (
    <>
      <Seo title="Book a call" path="/book" description={`Book a free intro call with ${site.name} to talk through your project.`} />
      <ContactSection site={site} initialTab="book" />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
