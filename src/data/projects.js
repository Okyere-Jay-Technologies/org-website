/**
 * Projects.
 *
 * The company has delivered projects; their details are still to be supplied.
 * Until then these entries are SAMPLES (template mockups): `sample: true`.
 * Samples must never carry a client, date, metrics or results, and are shown
 * with a visible "Sample project" badge. Sample detail pages are noindex.
 * `scope` lists the kind of work such an engagement usually involves.
 *
 * To add a real project: add an entry without `sample`, with real details approved
 * by the company, and remove the samples it replaces.
 */
export const projects = [
  {
    slug: "sample-cloud-migration",
    sample: true,
    title: "Cloud platform migration",
    service: "cloud-devops",
    image: "/images/projects/sample-cloud.webp",
    summary: "A typical engagement: moving on-premises applications to a secure, automated cloud platform.",
    scope: [
      "Assess the current applications, data and dependencies",
      "Design the target cloud architecture and landing zone",
      "Automate infrastructure and deployments with code",
      "Migrate workloads in planned stages with rollback options",
      "Set up monitoring, cost controls and handover to the operations team",
    ],
  },
  {
    slug: "sample-data-ai-pipeline",
    sample: true,
    title: "Data and AI pipeline",
    service: "ai-data-automation",
    image: "/images/projects/sample-data.webp",
    summary: "A typical engagement: joining data sources into one governed pipeline for reporting and machine learning.",
    scope: [
      "Map the data sources, owners and quality issues",
      "Build ingestion and transformation into a central store",
      "Apply access rules, lineage and data quality checks",
      "Deliver dashboards and models on the governed data",
      "Train the team to run and extend the pipeline",
    ],
  },
  {
    slug: "sample-zero-trust",
    sample: true,
    title: "Zero-trust security architecture",
    service: "cybersecurity",
    image: "/images/projects/sample-security.webp",
    summary: "A typical engagement: replacing perimeter-based access with identity-based controls and monitoring.",
    scope: [
      "Review identities, devices, applications and access paths",
      "Define access policies based on identity and device health",
      "Introduce single sign-on and multi-factor authentication",
      "Segment networks and protect sensitive systems",
      "Add continuous monitoring and an incident response plan",
    ],
  },
  {
    slug: "sample-connected-monitoring",
    sample: true,
    title: "Connected monitoring platform",
    service: "iot",
    image: "/images/projects/sample-connected.webp",
    summary: "A typical engagement: linking sensors and equipment to a real-time dashboard with automated alerts.",
    scope: [
      "Select sensors, gateways and connectivity for the site",
      "Collect device data securely into a cloud platform",
      "Build a real-time dashboard for operators",
      "Configure alert rules and notifications",
      "Plan device management, updates and support",
    ],
  },
];

export const hasRealProjects = projects.some((project) => !project.sample);
