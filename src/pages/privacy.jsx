import CTASection from "@/components/ui/CTASection";
import LegalDocument from "@/components/ui/LegalDocument";
import PageHero from "@/components/ui/PageHero";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { pageProps } from "@/lib/content";

/**
 * Privacy Policy, written for Ghana's Data Protection Act, 2012 (Act 843) and modelled on the
 * structure used by established technology companies (summary, contents, numbered sections).
 * Every statement must match what the site actually does: update this page when the data flows,
 * providers or retention rules change. Have it reviewed by a Ghanaian legal adviser.
 */
const UPDATED = "2026-12-27";

export default function PrivacyPage() {
  const { site } = useSiteData();
  const legal = site.legal ?? {};
  const privacyEmail = legal.privacyEmail || site.email;
  const mail = <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a>;
  const address = `${site.address.street}, ${site.address.city}, ${site.address.country}`;

  const summary = (
    <ul>
      <li>We collect what you send us (enquiries, job applications) and limited technical data needed to run and protect the site.</li>
      <li>We use it to reply to you, assess applications, keep the site secure and, only if you agree, understand how the site is used.</li>
      <li>We never sell your personal data, and we do not use it for advertising.</li>
      <li>If you subscribe to our newsletter, we email you only about the topics you chose, and every email has a one-click unsubscribe link.</li>
      <li>Job applications and CVs are deleted automatically after {site.retentionDays} days unless you join us.</li>
      <li>You can ask to see, correct or delete your data at any time by emailing {privacyEmail}.</li>
    </ul>
  );

  const sections = [
    {
      id: "who-we-are",
      title: "Who we are",
      body: (
        <>
          <p>
            {site.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;) is a technology solutions and consulting company based at {address}.
            {legal.companyRegistration ? ` We are registered in Ghana under company number ${legal.companyRegistration}.` : ""}
          </p>
          <p>
            For personal data collected through this website ({site.url}), we are the data controller under the Data Protection Act, 2012 (Act 843).
            {legal.dataProtectionRegistration
              ? ` We are registered with the Data Protection Commission of Ghana under registration number ${legal.dataProtectionRegistration}.`
              : ""}
          </p>
          <p>This policy explains what we collect, why, who we share it with, how long we keep it and the choices and rights you have. Questions go to {mail}.</p>
        </>
      ),
    },
    {
      id: "scope",
      title: "What this policy covers",
      body: (
        <>
          <p>This policy covers our website, its contact and job application forms, and the related email we send. It does not cover:</p>
          <ul>
            <li>Data we process <strong>on behalf of our clients</strong> while delivering a project. That processing is governed by our contract with the client, who is the controller of that data.</li>
            <li>Third-party websites and services we link to (for example WhatsApp or social networks). Their own privacy policies apply.</li>
          </ul>
        </>
      ),
    },
    {
      id: "data-we-collect",
      title: "Information we collect",
      body: (
        <>
          <h3>Information you give us</h3>
          <ul>
            <li><strong>Contact form:</strong> your name, email address, the subject and your message.</li>
            <li><strong>Job applications:</strong> your name, email address, the role you are applying for, your covering note and, if you attach one, your CV (PDF, DOC or DOCX). Please do not include sensitive personal data (such as health, religious beliefs or national ID numbers) in your CV or note; we do not need it.</li>
            <li><strong>Call bookings:</strong> when you book a call, Cal.com collects your name, email address, the time you choose, your time zone and any notes you add, and passes the booking details to us.</li>
            <li id="newsletter"><strong>Newsletter and alerts:</strong> your email address, optional first name, the topics you chose (job openings, company news, insights), when and where on the site you signed up, when you confirmed, the wording you agreed to, and a one-way hash of your IP address as a record of consent. We add you only after you click the confirmation link we email you (double opt-in). We use this to send the emails you asked for, at most a few a month, and we never sell or share the list. Every email has a one-click unsubscribe link; after you unsubscribe we keep your address only as &ldquo;unsubscribed&rdquo; so you are not emailed again, or delete it on request. Our legal basis is your consent, which you can withdraw at any time.</li>
            <li><strong>Email and WhatsApp:</strong> anything you choose to send us directly, including your contact details.</li>
          </ul>
          <h3>Information collected automatically</h3>
          <ul>
            <li><strong>Technical and security data:</strong> IP address, browser and device type, pages requested and the time of the request. Our hosting provider records this in server logs, and we use IP addresses briefly to limit repeated form submissions and protect the site from abuse.</li>
            <li><strong>Bot protection:</strong> our forms use Cloudflare Turnstile, which assesses browser signals to tell people from automated abuse.</li>
            <li><strong>Analytics (only with your consent):</strong> if you choose &ldquo;Accept analytics&rdquo;, Google Analytics collects information about how you use the site (pages viewed, approximate location, device) with IP anonymisation enabled. If you choose &ldquo;Necessary only&rdquo;, the analytics script is never loaded.</li>
          </ul>
          <h3>Staff accounts</h3>
          <p>If you are a member of our staff with access to the site&rsquo;s administration area, we also process your account details, role and an audit record of administrative actions, to keep the system secure and accountable.</p>
        </>
      ),
    },
    {
      id: "how-we-use",
      title: "How we use your information and our legal bases",
      body: (
        <>
          <p>Act 843 requires a lawful reason for each use of personal data. Ours are:</p>
          <div className="ojt-table-wrap">
            <table className="ojt-legal-table">
              <thead>
                <tr>
                  <th scope="col">Purpose</th>
                  <th scope="col">Legal basis</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Replying to your enquiry and following up on it</td><td>Steps you asked us to take before a possible contract; our legitimate interest in responding to people who contact us</td></tr>
                <tr><td>Scheduling and holding a call you booked, and sending reminders about it</td><td>Steps you asked us to take before a possible contract</td></tr>
                <tr><td>Assessing your job application and contacting you about it</td><td>Steps you asked us to take before a possible employment contract</td></tr>
                <tr><td>Sending confirmation emails with your reference number</td><td>Legitimate interest in confirming we received your message</td></tr>
                <tr><td>Keeping the site and our systems secure, preventing spam and abuse</td><td>Legitimate interest in protecting our services and users</td></tr>
                <tr><td>Understanding how the site is used (analytics)</td><td>Your consent, which you can withdraw at any time</td></tr>
                <tr><td>Keeping records required by law and defending legal claims</td><td>Legal obligation; legitimate interest</td></tr>
              </tbody>
            </table>
          </div>
          <p>We do not make decisions about you based solely on automated processing, and we do not use your data for advertising or sell it to anyone.</p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "Who we share it with",
      body: (
        <>
          <p>We share personal data only with service providers that help us run the site, under agreements that require them to protect it and use it only on our instructions:</p>
          <div className="ojt-table-wrap">
            <table className="ojt-legal-table">
              <thead>
                <tr>
                  <th scope="col">Provider</th>
                  <th scope="col">What they do for us</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Vercel Inc.</td><td>Website hosting and delivery, server logs</td></tr>
                <tr><td>Supabase Inc.</td><td>Database, file storage for CVs and staff sign-in</td></tr>
                <tr><td>Zoho Corporation</td><td>Company email: receiving your messages and sending our replies and confirmations</td></tr>
                <tr><td>Cloudflare, Inc.</td><td>Turnstile bot protection on our forms</td></tr>
                <tr><td>Cal.com, Inc.</td><td>Call scheduling: the booking calendar on our contact and booking pages, invitations and reminders</td></tr>
                <tr><td>Google LLC (Google Meet / Calendar)</td><td>Video link and calendar invitation for calls you book</td></tr>
                <tr><td>Google LLC</td><td>Google Analytics, only if you accept analytics</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            If you contact us on WhatsApp, your messages are handled by WhatsApp (Meta Platforms) under its own terms and privacy policy. We may also disclose information when required by law, a court order or a lawful request from a public authority, to protect our rights or the safety of others, or to a successor if our business is reorganised or sold, in which case this policy continues to apply.
          </p>
        </>
      ),
    },
    {
      id: "transfers",
      title: "International transfers",
      body: (
        <p>
          Some of our providers store or process data outside Ghana, including in the United States and the European Union. Where this happens we rely on providers that offer contractual data protection commitments and recognised safeguards, so your data receives a level of protection consistent with Act 843.
        </p>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <ul>
          <li><strong>Job applications and CVs:</strong> deleted automatically {site.retentionDays} days after you apply, unless you are hired, in which case relevant information moves to your employee record.</li>
          <li><strong>Call bookings:</strong> kept with your enquiry records and handled the same way.</li>
          <li><strong>Enquiries and related email:</strong> kept for as long as needed to handle your enquiry and any resulting work, and reviewed at least once a year. Enquiries that did not lead to a business relationship are deleted within 3 years.</li>
          <li><strong>Email delivery records:</strong> kept to confirm what we sent and when. One-time links (for example password resets) are never stored in them.</li>
          <li><strong>Analytics data:</strong> retained by Google Analytics under the retention period configured in our account (no longer than 14 months).</li>
          <li><strong>Security and audit records:</strong> kept as long as needed to protect our systems and meet legal obligations.</li>
        </ul>
      ),
    },
    {
      id: "security",
      title: "How we protect it",
      body: (
        <p>
          We use encryption in transit (HTTPS) for the whole site, private storage for CVs, role-based access so staff see only what their job needs, rate limits and bot protection on forms, and an audit trail of administrative actions. No system is completely secure, so if we become aware of a breach that is likely to affect you, we will notify you and the Data Protection Commission as the law requires.
        </p>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and similar technologies",
      body: (
        <>
          <p>We keep this to a minimum:</p>
          <div className="ojt-table-wrap">
            <table className="ojt-legal-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr><td><code>ojt-theme</code></td><td>Necessary (local storage)</td><td>Remembers light or dark mode</td></tr>
                <tr><td><code>ojt-cookie-consent</code></td><td>Necessary (local storage)</td><td>Remembers your analytics choice</td></tr>
                <tr><td>Supabase sign-in cookies</td><td>Necessary (staff only)</td><td>Keep staff signed in to the administration area</td></tr>
                <tr><td>Cloudflare Turnstile</td><td>Necessary</td><td>Protect forms from automated abuse</td></tr>
                <tr><td>Cal.com cookies</td><td>Functional (on the contact and booking pages)</td><td>Run the scheduler; set by Cal.com under its own policy</td></tr>
                <tr><td><code>_ga</code>, <code>_ga_*</code></td><td>Analytics (consent)</td><td>Google Analytics usage measurement</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            To change your analytics choice, clear this site&rsquo;s data in your browser (which removes <code>ojt-cookie-consent</code>) and the banner will ask again. Our fonts are served from our own domain, so loading the site sends no requests to Google Fonts.
          </p>
        </>
      ),
    },
    {
      id: "your-rights",
      title: "Your rights",
      body: (
        <>
          <p>Under Act 843 you have the right to:</p>
          <ul>
            <li>be told whether we hold personal data about you and receive a copy of it;</li>
            <li>have inaccurate data corrected and incomplete data completed;</li>
            <li>have your data deleted or destroyed where we no longer have a lawful reason to keep it;</li>
            <li>object to processing based on our legitimate interests, and to direct marketing at any time;</li>
            <li>withdraw consent (for analytics) at any time, without affecting processing before you withdrew it.</li>
          </ul>
          <p>
            To use any of these rights, email {mail}. We may ask you to confirm your identity, and we will respond within the time the law allows. You also have the right to complain to the <strong>Data Protection Commission of Ghana</strong> (dataprotection.org.gh). We would appreciate the chance to resolve your concern first.
          </p>
        </>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: <p>Our website and services are intended for businesses and adults. We do not knowingly collect personal data from children under 18. If you believe a child has sent us personal data, contact us and we will delete it.</p>,
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: <p>We will update this policy when our practices, providers or the law change, and revise the date at the top. If a change materially affects how we use data we already hold, we will tell affected people directly where we can.</p>,
    },
    {
      id: "contact",
      title: "Contact us",
      body: (
        <p>
          {site.name}, {address}. Email {mail} or call <a href={site.phone.href}>{site.phone.display}</a>.
        </p>
      ),
    },
  ];

  return (
    <>
      <Seo title="Privacy Policy" path="/privacy" description={`How ${site.name} collects, uses and protects personal information, and your rights under Ghana's Data Protection Act.`} />
      <PageHero eyebrow="Legal" title="Privacy Policy" lead={`How ${site.name} collects, uses and protects your personal information.`} />
      <LegalDocument label="Privacy Policy" updated={UPDATED} summary={summary} sections={sections} />
      <CTASection eyebrow="Questions?" title="Privacy questions?" text={`Email ${privacyEmail} and we will get back to you.`} />
    </>
  );
}

export async function getStaticProps() {
  return pageProps();
}
