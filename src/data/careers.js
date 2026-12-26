/**
 * Open roles.
 *
 * While no confirmed vacancies exist, these entries are SAMPLES: `sample: true`.
 * They show the shape of roles the company typically hires for.
 * Sample roles carry no salary, no location details beyond "Accra, Ghana" and
 * no headcount. Each is marked with a visible badge and is noindex.
 *
 * To add a real role: add an entry without `sample`, confirm all fields with HR
 * and remove the samples once real roles are posted.
 *
 * `type`: "Full-time" | "Contract" | "Part-time"
 * `dept`: department label shown as a filter
 * `body`: same block format as blog posts (p, h2, list, steps, quote)
 */
export const DEPARTMENTS = ["Engineering", "Cloud & DevOps", "Cybersecurity", "Data & AI", "Consulting"];

export const roles = [
  {
    slug: "sample-software-engineer",
    sample: true,
    title: "Software Engineer",
    dept: "Engineering",
    type: "Full-time",
    location: "Accra, Ghana",
    summary: "Design, build and ship reliable software as part of a cross-functional engineering team.",
    body: [
      { type: "h2", text: "About the role" },
      { type: "p", text: "You will work alongside product, design and infrastructure colleagues to build features across a range of client engagements. The work spans backend APIs, frontend interfaces and the integrations between them." },
      { type: "h2", text: "What you will do" },
      { type: "list", items: ["Design and implement features from requirements to production", "Write tests and participate in code review", "Work with clients during discovery and delivery phases", "Help maintain and improve shared engineering practices"] },
      { type: "h2", text: "What we are looking for" },
      { type: "list", items: ["Experience building production software in one or more languages", "Comfort with version control, testing and continuous delivery", "Clear written and verbal communication", "Curiosity and a willingness to learn new technologies"] },
    ],
  },
  {
    slug: "sample-data-ai-engineer",
    sample: true,
    title: "Data & AI Engineer",
    dept: "Data & AI",
    type: "Full-time",
    location: "Accra, Ghana",
    summary: "Build data pipelines, analytical models and AI-assisted features for client platforms.",
    body: [
      { type: "h2", text: "About the role" },
      { type: "p", text: "You will help clients get value from their data: building pipelines that join and clean data, creating models that surface insight, and integrating AI capabilities into the products we deliver." },
      { type: "h2", text: "What you will do" },
      { type: "list", items: ["Design and build data pipelines and warehouses", "Train and evaluate machine learning models", "Integrate AI APIs and tools into client systems", "Document and hand over data assets to client teams"] },
      { type: "h2", text: "What we are looking for" },
      { type: "list", items: ["Experience with SQL and at least one data processing framework", "Familiarity with machine learning concepts and Python", "Ability to explain findings to non-technical audiences", "Attention to data quality, governance and privacy"] },
    ],
  },
  {
    slug: "sample-technology-consultant",
    sample: true,
    title: "Technology Consultant",
    dept: "Consulting",
    type: "Full-time",
    location: "Accra, Ghana",
    summary: "Help clients plan and shape technology programs, from strategy through to delivery.",
    body: [
      { type: "h2", text: "About the role" },
      { type: "p", text: "You will work directly with clients to understand their goals, define the technology approach and help steer delivery. You will draw on our full range of services and work closely with engineering and data teams." },
      { type: "h2", text: "What you will do" },
      { type: "list", items: ["Lead discovery and scoping conversations with clients", "Develop technology strategies and roadmaps", "Define requirements and work with delivery teams", "Facilitate workshops and present recommendations"] },
      { type: "h2", text: "What we are looking for" },
      { type: "list", items: ["Experience in a technology consulting or product role", "Strong written and verbal communication", "Ability to simplify complex topics for different audiences", "Broad curiosity about technology and its business applications"] },
    ],
  },
  {
    slug: "sample-cloud-devops-engineer",
    sample: true,
    title: "Cloud & DevOps Engineer",
    dept: "Cloud & DevOps",
    type: "Full-time",
    location: "Accra, Ghana",
    summary: "Architect cloud infrastructure, automate CI/CD pipelines and strengthen reliability across production systems.",
    body: [
      { type: "h2", text: "About the role" },
      { type: "p", text: "You will build and operate resilient cloud environments, container platforms and automated delivery workflows that help engineering teams ship safely." },
      { type: "h2", text: "What you will do" },
      { type: "list", items: ["Design infrastructure as code for cloud deployments", "Build automated CI/CD pipelines with testing and security checks", "Configure monitoring, logging and alerting for production services", "Support incident response and post-incident improvements"] },
      { type: "h2", text: "What we are looking for" },
      { type: "list", items: ["Hands-on experience with AWS, Azure or Google Cloud", "Familiarity with containers, Linux and CI/CD automation", "Careful approach to security, backups and cost awareness", "Clear documentation and collaborative problem solving"] },
    ],
  },
  {
    slug: "sample-cybersecurity-engineer",
    sample: true,
    title: "Cybersecurity Engineer",
    dept: "Cybersecurity",
    type: "Full-time",
    location: "Accra, Ghana",
    summary: "Help organizations assess risk, implement zero-trust controls and build security into software and infrastructure.",
    body: [
      { type: "h2", text: "About the role" },
      { type: "p", text: "You will work across engineering and consulting teams to perform security assessments, harden cloud and application architectures and guide practical remediation." },
      { type: "h2", text: "What you will do" },
      { type: "list", items: ["Conduct application, cloud and network security assessments", "Advise teams on identity, access management and zero-trust design", "Integrate security scanning into delivery pipelines", "Help draft security standards, policies and response plans"] },
      { type: "h2", text: "What we are looking for" },
      { type: "list", items: ["Practical grounding in web, API or cloud security", "Ability to prioritize risk and explain trade-offs clearly", "Interest in applied cryptography and compliance frameworks", "Strong ethical standards and attention to detail"] },
    ],
  },
];
