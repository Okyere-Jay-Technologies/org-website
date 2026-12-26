/**
 * Frequently asked questions, grouped by topic.
 * Answers only restate what the site already says (services, process, contact details).
 * They make no promises about prices, timelines, guarantees or response times:
 * add those only once the company confirms them.
 * `link` is optional: { label, href } shown after the answer.
 */
export const faq = [
  {
    id: "working-with-us",
    title: "Working with us",
    items: [
      {
        q: "How do I start a project with you?",
        a: "Send us a short description of what you want to achieve through the contact form, by email or by phone. We will arrange a first conversation to understand the problem, then suggest an approach and next steps.",
        link: { label: "Contact us", href: "/contact" },
      },
      {
        q: "What happens after the first conversation?",
        a: "Every engagement follows the same clear process: discover, architect, build, secure and test, deploy, then monitor and improve. You see working results early and decide each next stage with us.",
        link: { label: "See our process", href: "/services#service-process" },
      },
      {
        q: "How much does a project cost?",
        a: "It depends on the scope, the technology and how you want to work with us. After the discovery conversation we prepare a proposal with the scope, stages and costs, so you can decide with full information.",
      },
      {
        q: "Do you support systems after they go live?",
        a: "Yes. Monitoring and improving what we deliver is the last step of our process. We can also train your team to run and extend the system themselves.",
      },
    ],
  },
  {
    id: "services",
    title: "Services and industries",
    items: [
      {
        q: "What services do you offer?",
        a: "We work across ten service areas: AI, data and intelligent automation; software engineering; digital platforms and product development; cloud and DevOps; cybersecurity; IoT and connected systems; digital consulting; tech training and capacity building; BPO services; and research and development.",
        link: { label: "All services", href: "/services" },
      },
      {
        q: "Which industries do you work with?",
        a: "We work with financial services, healthcare, government and the public sector, education, energy and utilities, manufacturing and logistics, retail and e-commerce, and telecommunications.",
        link: { label: "Industries we serve", href: "/industries" },
      },
      {
        q: "Can you work with our existing systems and vendors?",
        a: "Yes. Integration is a core part of what we do. We design around the systems you already have and work alongside your other technology partners.",
        link: { label: "Partners", href: "/partners" },
      },
      {
        q: "Do you offer training for our staff?",
        a: "Yes. Tech training and capacity building is one of our service areas, and we include knowledge transfer in our projects so your team can own what we build.",
        link: { label: "Training programs", href: "/services/training" },
      },
    ],
  },
  {
    id: "company",
    title: "About the company",
    items: [
      {
        q: "Where are you based?",
        a: "Our office is on Lower Mccarthy Hills Avenue, Accra, Ghana.",
        link: { label: "About us", href: "/about" },
      },
      {
        q: "How do I apply for a job?",
        a: "Open roles are listed on our Careers page, where you can apply online with your CV. If there is no role that fits, you can still send us a general application.",
        link: { label: "Careers", href: "/careers" },
      },
      {
        q: "How do you handle our data and security?",
        a: "Security and privacy are part of the design from the first day, not an audit at the end. Our Privacy Policy explains how we handle personal information shared through this website.",
        link: { label: "Privacy Policy", href: "/privacy" },
      },
    ],
  },
];
