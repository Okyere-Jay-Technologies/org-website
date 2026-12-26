import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { pageProps } from "@/lib/content";

/**
 * Privacy Policy.
 * DRAFT — awaiting review by the company and its legal adviser before launch.
 * Content reflects common practice for a technology services company in Ghana.
 */
const LAST_UPDATED = "2025-01-01";

export default function PrivacyPage() {
  const { site } = useSiteData();

  return (
    <>
      <Seo title="Privacy Policy" path="/privacy" description={`How ${site.name} collects, uses and protects personal information.`} />
      <PageHero eyebrow="Legal" title="Privacy Policy" lead={`How ${site.name} collects, uses and protects your personal information.`}>
        <p className="ojt-notice">
          <Badge tone="placeholder">Draft</Badge> This policy is a draft awaiting review before the site launches. It does not yet constitute a binding document.
        </p>
      </PageHero>

      <section className="ojt-section" aria-label="Privacy Policy">
        <div className="ojt-container">
          <div className="ojt-prose ojt-legal">
            <p className="ojt-legal__meta">Last updated: {new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(LAST_UPDATED))}</p>

            <h2>Who we are</h2>
            <p>{site.name} is a technology solutions and consulting company registered in Ghana, with offices at {site.address.street}, {site.address.city}, {site.address.country}. We are the data controller for personal information collected through this website.</p>
            <p>Contact us at <a href={`mailto:${site.email}`}>{site.email}</a> for any privacy-related questions.</p>

            <h2>What information we collect</h2>
            <p>We collect information you give us directly:</p>
            <ul>
              <li><strong>Contact form:</strong> name, email address, subject and message.</li>
              <li><strong>Job applications:</strong> name, email address, covering note and an optional CV.</li>
            </ul>
            <p>We may also collect information automatically when you visit the site, such as your IP address, browser type, pages visited and time of visit, subject to your cookie preferences.</p>

            <h2>How we use your information</h2>
            <ul>
              <li>To respond to your enquiry or application.</li>
              <li>To send you an acknowledgment of your message or application.</li>
              <li>To analyse how the site is used so we can improve it (analytics, subject to consent).</li>
              <li>To comply with legal obligations.</li>
            </ul>

            <h2>Legal basis for processing</h2>
            <p>We process your information on the basis of your consent (where you submit a form), our legitimate interest in running our business and responding to enquiries, and our legal obligations under applicable law.</p>

            <h2>How long we keep your information</h2>
            <ul>
              <li><strong>Contact enquiries:</strong> we keep these for as long as necessary to respond to and follow up your enquiry, and no longer than three years.</li>
              <li><strong>Job applications and CVs:</strong> we keep applications for {site.retentionDays} days, then delete them unless you have been offered a role.</li>
            </ul>

            <h2>Who we share your information with</h2>
            <p>We use the following third-party services that may process your data:</p>
            <ul>
              <li><strong>Resend</strong> — email delivery for contact and application acknowledgments.</li>
              <li><strong>Vercel</strong> — website hosting and infrastructure.</li>
              <li><strong>Google Analytics</strong> — website analytics, only when you have accepted analytics cookies.</li>
            </ul>
            <p>We do not sell your personal information or share it with third parties for their own marketing purposes.</p>

            <h2>Your rights</h2>
            <p>Under applicable data protection law you have the right to access, correct or delete your personal information, to object to or restrict how we process it, and to withdraw consent at any time. To exercise any of these rights, email us at <a href={`mailto:${site.email}`}>{site.email}</a>.</p>

            <h2>Cookies</h2>
            <p>We use strictly necessary cookies to make the site work (for example to remember your theme preference). We use analytics cookies only if you accept them through the cookie consent banner. You can change your cookie preferences at any time.</p>

            <h2>Changes to this policy</h2>
            <p>We will update this page when our practices change. We will note the date it was last updated at the top.</p>
          </div>
        </div>
      </section>

      <CTASection eyebrow="Questions?" title="Privacy questions?" text={`Email us at ${site.email} and we will respond within a reasonable time.`} />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
