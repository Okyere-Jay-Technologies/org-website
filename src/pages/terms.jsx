import Link from "next/link";
import CTASection from "@/components/ui/CTASection";
import LegalDocument from "@/components/ui/LegalDocument";
import PageHero from "@/components/ui/PageHero";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { pageProps } from "@/lib/content";

/**
 * Website Terms of Use, governed by the laws of Ghana (including the Electronic Transactions
 * Act, 2008 (Act 772)). Covers use of the website only: client engagements are governed by a
 * separate signed agreement. Have it reviewed by a Ghanaian legal adviser.
 */
const UPDATED = "2026-12-26";

export default function TermsPage() {
  const { site } = useSiteData();
  const legal = site.legal ?? {};
  const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;
  const address = `${site.address.street}, ${site.address.city}, ${site.address.country}`;

  const summary = (
    <ul>
      <li>These terms cover using our website. Paid work is governed by a separate written agreement.</li>
      <li>Use the site lawfully and do not try to break, overload or misuse it or its forms.</li>
      <li>Our content and brand belong to us; you can read and share links to it, but not copy it as your own.</li>
      <li>Information on the site is general and not professional advice for your specific situation.</li>
      <li>Ghanaian law applies, and we will always try to resolve a concern with you directly first.</li>
    </ul>
  );

  const sections = [
    {
      id: "agreement",
      title: "About these terms",
      body: (
        <>
          <p>
            These Terms of Use (&ldquo;Terms&rdquo;) apply to your use of the website at <a href={site.url}>{site.url}</a> (the &ldquo;Site&rdquo;), operated by {site.name} of {address}
            {legal.companyRegistration ? `, company number ${legal.companyRegistration}` : ""} (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;).
          </p>
          <p>By using the Site you agree to these Terms and to our <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use the Site. If you use the Site on behalf of an organisation, you confirm you are authorised to accept these Terms for it.</p>
        </>
      ),
    },
    {
      id: "services",
      title: "Our services and client agreements",
      body: (
        <p>
          The Site describes our technology and consulting services. Descriptions, case studies, sample projects and figures are for general information and do not form an offer. Any engagement with us is governed by a separate written proposal, statement of work or agreement signed by both parties, which takes priority over these Terms for that work.
        </p>
      ),
    },
    {
      id: "acceptable-use",
      title: "Acceptable use",
      body: (
        <>
          <p>You may use the Site for lawful purposes only. You must not:</p>
          <ul>
            <li>attempt to gain unauthorised access to the Site, its administration area, servers or data, or test its security without our written permission;</li>
            <li>interfere with the Site&rsquo;s operation, including by introducing malware or placing excessive load on it (for example with automated scraping or repeated form submissions);</li>
            <li>use our forms to send spam, unlawful, misleading, defamatory or harmful content;</li>
            <li>impersonate any person or misrepresent your identity or affiliation, including in a job application;</li>
            <li>use the Site in breach of any applicable law, including the Electronic Transactions Act, 2008 (Act 772) and the Cybersecurity Act, 2020 (Act 1038).</li>
          </ul>
          <p>We may restrict or block access to anyone who breaches these rules.</p>
        </>
      ),
    },
    {
      id: "submissions",
      title: "Enquiries and applications you send us",
      body: (
        <>
          <p>When you contact us or apply for a role, you confirm that the information is accurate and that you have the right to share it, including any third-party details. We handle it as described in our <Link href="/privacy">Privacy Policy</Link>.</p>
          <p>Sending us an enquiry does not create a client relationship, and submitting an application does not create an offer of employment. Please do not send confidential information or ideas through the website until an appropriate agreement (such as a non-disclosure agreement) is in place.</p>
        </>
      ),
    },
    {
      id: "intellectual-property",
      title: "Intellectual property",
      body: (
        <p>
          The Site and its content, including text, graphics, images, logos, the {site.name} name and brand, and the underlying code, belong to us or our licensors and are protected by the Copyright Act, 2005 (Act 690), trademark law and international treaties. You may view the Site and share links to it. You may not copy, reproduce, modify, republish or commercially exploit any part of it, or use our name or logo in a way that suggests endorsement, without our prior written permission. Third-party names and logos remain the property of their owners.
        </p>
      ),
    },
    {
      id: "accuracy",
      title: "Information on the Site",
      body: (
        <p>
          We work to keep the Site accurate and current, but content is provided for general information only. It is not professional, legal, security or financial advice for your circumstances, and you should not rely on it without advice specific to your situation. We may change, update or remove content at any time without notice.
        </p>
      ),
    },
    {
      id: "third-parties",
      title: "Third-party links and services",
      body: <p>The Site links to third-party websites and services (for example WhatsApp, maps or social networks). We do not control them and are not responsible for their content, availability or privacy practices. A link does not imply endorsement.</p>,
    },
    {
      id: "availability",
      title: "Availability",
      body: <p>We aim to keep the Site available, but we do not guarantee it will be uninterrupted, secure or free of errors, and we may suspend or change it for maintenance, security or business reasons.</p>,
    },
    {
      id: "disclaimer",
      title: "Disclaimer",
      body: <p>To the extent permitted by law, the Site is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind, whether express or implied, including warranties of accuracy, fitness for a particular purpose and non-infringement.</p>,
    },
    {
      id: "liability",
      title: "Limitation of liability",
      body: (
        <>
          <p>To the fullest extent permitted by law, we are not liable for any indirect, incidental, special or consequential loss, or for loss of profit, revenue, data or business opportunity, arising from your use of, or inability to use, the Site or its content.</p>
          <p>Nothing in these Terms excludes or limits liability that cannot be excluded or limited under the laws of Ghana, including liability for fraud or for death or personal injury caused by negligence.</p>
        </>
      ),
    },
    {
      id: "indemnity",
      title: "Indemnity",
      body: <p>You agree to compensate us for reasonable losses and costs (including legal fees) that arise from your breach of these Terms or your misuse of the Site.</p>,
    },
    {
      id: "law",
      title: "Governing law and disputes",
      body: (
        <p>
          These Terms are governed by the laws of the Republic of Ghana. If a dispute arises, please contact us first so we can try to resolve it informally. If it cannot be resolved within 30 days, either party may refer it to the courts of Ghana, which will have exclusive jurisdiction, without prejudice to resolving it by mediation or arbitration under the Alternative Dispute Resolution Act, 2010 (Act 798) if both parties agree.
        </p>
      ),
    },
    {
      id: "general",
      title: "General",
      body: (
        <ul>
          <li>If any part of these Terms is found unenforceable, the rest remains in effect.</li>
          <li>If we do not enforce a right immediately, we have not waived it.</li>
          <li>These Terms, together with our Privacy Policy, are the entire agreement about your use of the Site.</li>
        </ul>
      ),
    },
    {
      id: "changes",
      title: "Changes to these Terms",
      body: <p>We may update these Terms from time to time and will revise the date at the top. Continuing to use the Site after a change means you accept the updated Terms.</p>,
    },
    {
      id: "contact",
      title: "Contact us",
      body: (
        <p>
          Questions about these Terms: {mail}, <a href={site.phone.href}>{site.phone.display}</a>, or write to {site.name}, {address}.
        </p>
      ),
    },
  ];

  return (
    <>
      <Seo title="Terms of Use" path="/terms" description={`The terms that apply when you use the ${site.name} website.`} />
      <PageHero eyebrow="Legal" title="Terms of Use" lead={`The terms that apply when you use the ${site.name} website.`} />
      <LegalDocument label="Terms of Use" updated={UPDATED} summary={summary} sections={sections} />
      <CTASection eyebrow="Questions?" title="Questions about these terms?" text={`Email ${site.email} and we will get back to you.`} />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
