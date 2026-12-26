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
export const POST_CATEGORIES = ["Cloud", "Data & AI", "Security"];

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
];
