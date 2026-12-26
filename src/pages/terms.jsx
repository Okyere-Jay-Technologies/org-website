import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { pageProps } from "@/lib/content";

/**
 * Terms and Conditions.
 * DRAFT — awaiting review by the company and its legal adviser before launch.
 */
const LAST_UPDATED = "2025-01-01";

export default function TermsPage() {
  const { site } = useSiteData();

  return (
    <>
      <Seo title="Terms and Conditions" path="/terms" description={`Terms and conditions for using the ${site.name} website.`} />
      <PageHero eyebrow="Legal" title="Terms and Conditions" lead={`Terms for using the ${site.name} website.`}>
        <p className="ojt-notice">
          <Badge tone="placeholder">Draft</Badge> This document is a draft awaiting review before the site launches. It does not yet constitute a binding document.
        </p>
      </PageHero>

      <section className="ojt-section" aria-label="Terms and Conditions">
        <div className="ojt-container">
          <div className="ojt-prose ojt-legal">
            <p className="ojt-legal__meta">Last updated: {new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(LAST_UPDATED))}</p>

            <h2>About these terms</h2>
            <p>These terms govern your use of the {site.name} website at <a href={site.url}>{site.url}</a>. By using the site, you accept these terms. If you do not accept them, please stop using the site.</p>

            <h2>Use of the site</h2>
            <p>You may use this site for lawful purposes only. You must not:</p>
            <ul>
              <li>Attempt to gain unauthorised access to any part of the site or its infrastructure.</li>
              <li>Use automated tools to scrape or copy content in a way that places excessive load on our servers.</li>
              <li>Use the site to send unsolicited communications or to distribute harmful content.</li>
              <li>Misrepresent your identity or affiliation when submitting a contact form or application.</li>
            </ul>

            <h2>Intellectual property</h2>
            <p>All content on this site — including text, graphics, logos and software — is the property of {site.name} or its licensors and is protected by applicable copyright and intellectual property law. You may not reproduce, distribute or create derivative works without our written permission.</p>

            <h2>Accuracy of information</h2>
            <p>We aim to keep the information on this site accurate and up to date, but we make no warranty about its completeness or fitness for any particular purpose. We may change, remove or update content at any time without notice.</p>

            <h2>Limitation of liability</h2>
            <p>To the fullest extent permitted by law, {site.name} is not liable for any loss or damage arising from your use of this site, including but not limited to indirect or consequential loss, loss of data or business interruption.</p>

            <h2>Third-party links</h2>
            <p>This site may contain links to third-party websites. We are not responsible for the content or practices of those sites and linking to them does not imply our endorsement.</p>

            <h2>Governing law</h2>
            <p>These terms are governed by the laws of Ghana. Any disputes arising from them will be subject to the exclusive jurisdiction of the courts of Ghana.</p>

            <h2>Changes to these terms</h2>
            <p>We may update these terms from time to time. We will note the date of the last update at the top of this page.</p>

            <h2>Contact us</h2>
            <p>For questions about these terms, email us at <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
          </div>
        </div>
      </section>

      <CTASection eyebrow="Questions?" title="Legal questions?" text={`Email us at ${site.email}.`} />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
