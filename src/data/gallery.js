/**
 * Gallery.
 *
 * ALL ITEMS ARE PLACEHOLDERS: they reuse the site's illustration images until the company
 * supplies real photos of events, the team, projects and training. Each one is labeled
 * "Placeholder image" on the page. To add a real photo: put it in public/images/gallery/,
 * register its alt text in src/data/images.js and set placeholder: false.
 */
export const GALLERY_CATEGORIES = ["Events", "Team", "Projects", "Training"];

export const gallery = [
  { id: "events-1", category: "Events", image: "/images/company/data-center.webp" },
  { id: "events-2", category: "Events", image: "/images/hero/network.webp" },
  { id: "events-3", category: "Events", image: "/images/services/bpo.webp" },
  { id: "team-1", category: "Team", image: "/images/company/office.webp" },
  { id: "team-2", category: "Team", image: "/images/services/digital-consulting.webp" },
  { id: "team-3", category: "Team", image: "/images/services/software-engineering.webp" },
  { id: "projects-1", category: "Projects", image: "/images/projects/sample-cloud.webp" },
  { id: "projects-2", category: "Projects", image: "/images/projects/sample-connected.webp" },
  { id: "projects-3", category: "Projects", image: "/images/projects/sample-security.webp" },
  { id: "training-1", category: "Training", image: "/images/services/training.webp" },
  { id: "training-2", category: "Training", image: "/images/company/devops-loop.webp" },
  { id: "training-3", category: "Training", image: "/images/services/ai-data-automation.webp" },
].map((item) => ({ ...item, caption: `${item.category}: placeholder image`, placeholder: true }));
