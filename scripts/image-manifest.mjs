/**
 * Curated images taken from the main branch (3D tech assets added for the earlier site).
 * `from` is a path on main (read with git show); `file` is a local path (used for the copies archived in
 * _unused/from-main/images/). `out` is the optimized WebP written under public/images/.
 * Images left out of this list are kept in _unused/from-main/ (Task 10).
 */
export const MAIN_REF = "main";

export const IMAGES = [
  { out: "hero/network.webp", from: "public/assets/imgs/service/1/service_tech_1.png" },
  { out: "backgrounds/cta.webp", from: "public/assets/imgs/hero/1/cyber_hero_bg.png" },

  { out: "services/software-engineering.webp", from: "public/assets/imgs/career/career_tech_4.png" },
  { out: "services/ai-data-automation.webp", from: "public/assets/imgs/testimonial/1/testimonial_tech_1.png" },
  { out: "services/cloud-devops.webp", from: "public/assets/imgs/career/career_tech_5.png" },
  { out: "services/cybersecurity.webp", from: "public/assets/imgs/service/1/service_tech_4.png" },
  { out: "services/iot.webp", from: "public/assets/imgs/story/story_tech_4.png" },
  { out: "services/digital-consulting.webp", from: "public/assets/imgs/career/career_tech_2.png" },
  { out: "services/research-development.webp", from: "public/assets/imgs/service/service_tech_4.png" },
  { out: "services/digital-platforms.webp", from: "public/assets/imgs/about/1/about_tech_2.png" },
  { out: "services/training.webp", from: "public/assets/imgs/career/career_tech_3.png" },
  { out: "services/bpo.webp", from: "public/assets/imgs/story/story_tech_3.png" },

  { out: "company/data-center.webp", from: "public/assets/imgs/story/story_tech_1.png" },
  { out: "company/office.webp", from: "public/assets/imgs/career/career_tech_3.png" },
  { out: "company/devops-loop.webp", from: "public/assets/imgs/service/service_tech_5.png" },

  { out: "projects/sample-cloud.webp", from: "public/assets/imgs/portfolio/1/portfolio_tech_3.png" },
  { out: "projects/sample-data.webp", from: "public/assets/imgs/service/1/service_tech_3.png" },
  { out: "projects/sample-security.webp", from: "public/assets/imgs/service/service_tech_3.png" },
  { out: "projects/sample-connected.webp", from: "public/assets/imgs/portfolio/1/portfolio_tech_1.png" },

  // Placeholder team portraits (AI-generated mockups, flagged as placeholders on the site).
  { out: "team/placeholder-1.webp", from: "public/assets/imgs/team/team_tech_2.png" },
  { out: "team/placeholder-2.webp", from: "public/assets/imgs/team/team_tech_4.png" },
  { out: "team/placeholder-3.webp", from: "public/assets/imgs/team/team_tech_3.png" },
];
