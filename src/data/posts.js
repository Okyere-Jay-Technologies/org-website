/**
 * Blog posts.
 *
 * Until the company publishes its own articles, these entries are SAMPLES:
 * `sample: true`. Samples are general guidance only. They carry no date, no named
 * author, no statistics and no client stories, show a visible "Sample article"
 * badge and are noindex.
 *
 * A post body is a list of blocks:
 *   { type: "p", text }             paragraph
 *   { type: "h2", text }            section heading
 *   { type: "list", items: [] }     bulleted list
 *   { type: "steps", items: [] }    numbered list
 *   { type: "quote", text }         pull quote
 *
 * To publish a real post: add an entry without `sample`, with `date` (YYYY-MM-DD)
 * and `author`, and remove the samples once there are three real posts.
 */
// Categories offered in the admin. The Blog page filter shows only those that have articles.
export const POST_CATEGORIES = [
  "Company news",
  "Insights",
  "Software engineering",
  "Cloud",
  "Data & AI",
  "Security",
  "DevOps",
  "IoT & hardware",
  "Training",
  "Research & development",
  "Case studies",
];

export const posts = [
  {
    slug: "sample-planning-a-cloud-migration",
    sample: true,
    title: "Planning a cloud migration: questions to answer first",
    category: "Cloud",
    image: "/images/projects/sample-cloud.webp",
    summary: "Moving to the cloud goes smoothly when a few questions are settled before any workload moves.",
    body: [
      {
        type: "p",
        text: "Most cloud migrations that run into trouble do so for reasons that were visible at the start. Answering a short set of questions early keeps the project predictable and the costs under control.",
      },
      { type: "h2", text: "Why are you moving?" },
      {
        type: "p",
        text: "Be specific about the goal. Faster releases, lower maintenance, better resilience and access to managed services each lead to different choices. Write the goal down and use it to judge every later decision.",
      },
      { type: "h2", text: "What do you have today?" },
      {
        type: "p",
        text: "Make an inventory of applications, databases, integrations and the people who own them. Note which systems depend on each other, because those usually need to move together.",
      },
      { type: "h2", text: "How will each application move?" },
      {
        type: "list",
        items: [
          "Rehost: move it as it is, when time matters most",
          "Replatform: make small changes to use managed services",
          "Refactor: rebuild parts of it to take full advantage of the cloud",
          "Retire or replace: drop it, or switch to a ready-made service",
        ],
      },
      { type: "h2", text: "How will you run it afterwards?" },
      {
        type: "p",
        text: "Plan monitoring, backups, access control and cost reporting before go-live, not after. Automating infrastructure with code from the start makes environments repeatable and changes easier to review.",
      },
      {
        type: "quote",
        text: "Move in stages, measure each stage and keep a way back. Small, reversible steps are what make a migration calm.",
      },
    ],
  },
  {
    slug: "sample-getting-data-ready-for-ai",
    sample: true,
    title: "Getting your data ready for AI",
    category: "Data & AI",
    image: "/images/projects/sample-data.webp",
    summary: "Useful AI starts with data you can find, trust and use safely. Here is where to begin.",
    body: [
      {
        type: "p",
        text: "AI projects depend on the data underneath them. Before choosing a model or a tool, it helps to know what data you have, how good it is and who is allowed to use it.",
      },
      { type: "h2", text: "Start with a clear question" },
      {
        type: "p",
        text: "Pick one decision or task you want to improve, such as forecasting demand or routing support requests. A narrow question tells you which data matters and how to judge success.",
      },
      { type: "h2", text: "Find and describe your data" },
      {
        type: "list",
        items: [
          "Where each data set lives and who owns it",
          "How often it is updated",
          "What each field means, in plain language",
          "Which fields contain personal or sensitive information",
        ],
      },
      { type: "h2", text: "Check quality early" },
      {
        type: "p",
        text: "Look for gaps, duplicates and values that do not match across systems. Fixing these at the source is usually cheaper than correcting them later in every report and model.",
      },
      { type: "h2", text: "Put governance in place" },
      {
        type: "steps",
        items: [
          "Decide who can access which data, and why",
          "Record where data comes from and how it changes",
          "Follow the data protection rules that apply to you",
          "Review models regularly for accuracy and fairness",
        ],
      },
      {
        type: "quote",
        text: "Good data foundations pay off on the first AI project and on every one after it.",
      },
    ],
  },
  {
    slug: "sample-security-basics",
    sample: true,
    title: "Security basics every organization should have",
    category: "Security",
    image: "/images/projects/sample-security.webp",
    summary: "A short list of controls that protect against the most common attacks, whatever your size.",
    body: [
      {
        type: "p",
        text: "Many security incidents start with simple gaps: a reused password, an unpatched system or a backup that was never tested. Closing these gaps is the most effective first step.",
      },
      { type: "h2", text: "Protect every account" },
      {
        type: "p",
        text: "Turn on multi-factor authentication for email, cloud services and remote access. Use a password manager, and remove accounts promptly when people leave.",
      },
      { type: "h2", text: "Keep systems up to date" },
      {
        type: "p",
        text: "Apply security updates to operating systems, applications and network devices on a regular schedule. Keep a list of what you run so nothing is forgotten.",
      },
      { type: "h2", text: "The essentials" },
      {
        type: "list",
        items: [
          "Multi-factor authentication on all important accounts",
          "Regular updates and a list of your systems",
          "Backups kept separately, and restores that are tested",
          "Least-privilege access, reviewed regularly",
          "Security awareness training for everyone",
          "A written plan for what to do when something goes wrong",
        ],
      },
      { type: "h2", text: "Prepare for incidents" },
      {
        type: "p",
        text: "Decide in advance who to call, how to isolate affected systems and how to communicate. A short, practiced plan is worth more than a long one nobody has read.",
      },
      {
        type: "quote",
        text: "Security is a habit, not a product. Small controls applied consistently stop most attacks.",
      },
    ],
  },
  {
    slug: "sample-scalable-architecture",
    sample: true,
    title: "Designing scalable architecture for high-traffic applications",
    category: "Cloud",
    image: "/images/company/data-center.webp",
    summary: "Core patterns for keeping web platforms fast and dependable as traffic and complexity grow.",
    body: [
      {
        type: "p",
        text: "Applications rarely break because of one dramatic flaw. More often, growth exposes tight coupling, slow database queries and manual release steps that were fine when traffic was light.",
      },
      { type: "h2", text: "Separate concerns cleanly" },
      {
        type: "p",
        text: "Keep web tiers stateless so additional instances can be added without moving user sessions around. Push heavy background tasks onto queues so user-facing requests stay responsive.",
      },
      { type: "h2", text: "Build resilience into data access" },
      {
        type: "list",
        items: [
          "Measure slow queries and add indexes before upgrading hardware",
          "Cache frequently read responses with clear expiry rules",
          "Use timeouts and bounded retries for external API calls",
          "Plan backups and test restores as part of routine operations",
        ],
      },
      { type: "h2", text: "Observe before scaling" },
      {
        type: "p",
        text: "Structured logs, metrics and distributed traces show where time is actually spent. Observability turns guesswork into clear engineering decisions.",
      },
      {
        type: "quote",
        text: "Design for the simplest architecture that can grow smoothly, and measure everything that matters.",
      },
    ],
  },
  {
    slug: "sample-zero-trust-networks",
    sample: true,
    title: "Zero-trust network models for modern organizations",
    category: "Security",
    image: "/images/services/cybersecurity.webp",
    summary: "Why identity, device health and least-privilege access matter more than a traditional office perimeter.",
    body: [
      {
        type: "p",
        text: "When staff work across offices, cloud apps and remote connections, trusting everything inside a single network boundary no longer protects sensitive systems.",
      },
      { type: "h2", text: "Verify every request" },
      {
        type: "p",
        text: "Zero-trust architecture evaluates identity, device posture and context before granting access to an application or data store, regardless of where the request originates.",
      },
      { type: "h2", text: "Practical starting steps" },
      {
        type: "steps",
        items: [
          "Centralize identity with single sign-on and multi-factor authentication",
          "Segment internal networks so lateral movement is restricted",
          "Grant narrow permissions and review elevated access regularly",
          "Monitor authentication events and alert on unusual patterns",
        ],
      },
      {
        type: "quote",
        text: "Assume the network is untrusted, and protect every workload on its own merits.",
      },
    ],
  },
  {
    slug: "sample-multi-cloud-strategy",
    sample: true,
    title: "Multi-cloud strategy: reducing vendor lock-in",
    category: "Cloud",
    image: "/images/services/cloud-devops.webp",
    summary: "How to balance portability, operational simplicity and cloud-native services without over-engineering.",
    body: [
      {
        type: "p",
        text: "Using more than one cloud provider can improve resilience and negotiation leverage, yet running everything identically everywhere adds real operational cost.",
      },
      { type: "h2", text: "Choose open foundations" },
      {
        type: "list",
        items: [
          "Package workloads in containers for consistent runtime behavior",
          "Define infrastructure with declarative code and version control",
          "Use standard observability formats rather than closed agents",
          "Keep application data models portable with documented schemas",
        ],
      },
      { type: "h2", text: "Adopt deliberately" },
      {
        type: "p",
        text: "Match each workload to the provider strengths that matter most, while keeping shared security policies, identity and deployment pipelines consistent across teams.",
      },
      {
        type: "quote",
        text: "Portability is a risk-management choice, not a reason to avoid useful managed services.",
      },
    ],
  },
  {
    slug: "sample-kubernetes-orchestration",
    sample: true,
    title: "Operating containers and Kubernetes reliably",
    category: "Cloud",
    image: "/images/company/devops-loop.webp",
    summary: "Operational habits that keep container platforms predictable for product engineering teams.",
    body: [
      {
        type: "p",
        text: "Container orchestration simplifies scaling and deployment, but clusters still need disciplined defaults for security, upgrades and resource planning.",
      },
      { type: "h2", text: "Set clear guardrails" },
      {
        type: "list",
        items: [
          "Define resource requests and limits for every workload",
          "Run containers as non-root users with minimal base images",
          "Automate health probes and rolling updates",
          "Store secrets outside container images and rotate them regularly",
        ],
      },
      { type: "h2", text: "Plan for upgrades early" },
      {
        type: "p",
        text: "Keep clusters close to supported releases and rehearse upgrades in staging environments before touching production traffic.",
      },
      {
        type: "quote",
        text: "A calm platform gives developers fast feedback and safe defaults.",
      },
    ],
  },
  {
    slug: "sample-smart-contract-security",
    sample: true,
    title: "Securing smart contracts: key auditing patterns",
    category: "Security",
    image: "/images/services/research-development.webp",
    summary: "Essential engineering checks when designing decentralized protocols and on-chain workflows.",
    body: [
      {
        type: "p",
        text: "Smart contracts execute immutably in public environments. Careful design, simple code paths and thorough testing are critical before any deployment.",
      },
      { type: "h2", text: "Common areas to inspect" },
      {
        type: "list",
        items: [
          "Access controls on administrative and upgrade functions",
          "Re-entrancy protection and safe external call ordering",
          "Input validation, boundary checks and arithmetic invariants",
          "Emergency pause procedures and clear incident ownership",
        ],
      },
      { type: "h2", text: "Test beyond happy paths" },
      {
        type: "p",
        text: "Combine unit tests, fuzzing and peer reviews with an independent external audit so subtle edge cases are caught before launch.",
      },
      {
        type: "quote",
        text: "Simplicity is the strongest security feature in cryptographic and on-chain code.",
      },
    ],
  },
  {
    slug: "sample-ai-threat-detection",
    sample: true,
    title: "AI-assisted threat detection in cybersecurity defense",
    category: "Data & AI",
    image: "/images/services/ai-data-automation.webp",
    summary: "How machine learning helps security teams surface anomalies faster while keeping humans in the loop.",
    body: [
      {
        type: "p",
        text: "Modern environments generate far more logs than any team can inspect manually. Applied analytics and machine learning help filter noise and highlight behavior worth investigating.",
      },
      { type: "h2", text: "Where models add value" },
      {
        type: "list",
        items: [
          "Spot unusual login times, locations or access patterns",
          "Group related alerts so analysts see full incident timelines",
          "Prioritize high-risk vulnerabilities using asset context",
          "Assist analysts with concise summaries during triage",
        ],
      },
      { type: "h2", text: "Keep oversight strong" },
      {
        type: "p",
        text: "Automated signals should support trained responders rather than replace judgment. Track false positives, audit automated actions and review model inputs regularly.",
      },
      {
        type: "quote",
        text: "Effective defense pairs fast pattern detection with clear human accountability.",
      },
    ],
  },
  {
    slug: "sample-sre-reliability-playbook",
    sample: true,
    title: "Site reliability fundamentals for distributed systems",
    category: "Cloud",
    image: "/images/hero/network.webp",
    summary: "Practical practices for setting service objectives, reducing manual toil and learning from incidents.",
    body: [
      {
        type: "p",
        text: "Reliability improves when engineering teams treat availability as a shared product feature with clear goals, automated safeguards and honest post-incident reviews.",
      },
      { type: "h2", text: "Four pillars to start with" },
      {
        type: "steps",
        items: [
          "Define meaningful service indicators tied to user experience",
          "Alert on symptoms that impact users rather than noisy raw metrics",
          "Automate repetitive operational tasks to reduce human error",
          "Run blameless reviews after incidents to turn lessons into fixes",
        ],
      },
      {
        type: "quote",
        text: "Resilient teams focus less on preventing every failure and more on recovering quickly and safely.",
      },
    ],
  },
];
