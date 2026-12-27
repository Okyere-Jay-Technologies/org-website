import { useSiteData } from "@/components/layout/SiteData";
import Button from "@/components/ui/Button";
import Seo from "@/components/ui/Seo";
import { pageProps } from "@/lib/content";

export default function ServerError() {
  const { site } = useSiteData();
  return (
    <>
      <Seo title="Something went wrong" path="/500" noindex />
      <section className="ojt-not-found" aria-labelledby="error-title">
        <div className="ojt-container">
          <p className="ojt-eyebrow">Error 500</p>
          <h1 id="error-title" className="ojt-not-found__title">
            Something went wrong on our side
          </h1>
          <p className="ojt-not-found__lead">
            Please try again in a moment. If the problem continues, email us at{" "}
            <a href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
          <div className="ojt-not-found__actions">
            <Button href="/" size="lg">
              Back to home
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

export async function getStaticProps() {
  // Error pages are built once; no time-based refresh.
  const { props } = await pageProps();
  return { props };
}
