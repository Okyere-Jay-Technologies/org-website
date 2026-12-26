/**
 * Projects.
 *
 * The company has delivered projects; their details are still to be supplied.
 * Until then these entries are SAMPLES (template mockups): `sample: true`.
 * Samples must never carry a client, date, metrics or results, and are shown
 * with a visible "Sample project" badge. Sample detail pages get noindex (Phase 4).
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
  },
  {
    slug: "sample-data-ai-pipeline",
    sample: true,
    title: "Data and AI pipeline",
    service: "ai-data-automation",
    image: "/images/projects/sample-data.webp",
    summary: "A typical engagement: joining data sources into one governed pipeline for reporting and machine learning.",
  },
  {
    slug: "sample-zero-trust",
    sample: true,
    title: "Zero-trust security architecture",
    service: "cybersecurity",
    image: "/images/projects/sample-security.webp",
    summary: "A typical engagement: replacing perimeter-based access with identity-based controls and monitoring.",
  },
  {
    slug: "sample-connected-monitoring",
    sample: true,
    title: "Connected monitoring platform",
    service: "iot",
    image: "/images/projects/sample-connected.webp",
    summary: "A typical engagement: linking sensors and equipment to a real-time dashboard with automated alerts.",
  },
];

export const hasRealProjects = projects.some((project) => !project.sample);
