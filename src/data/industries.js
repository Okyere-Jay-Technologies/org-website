/**
 * Industries the company works with. Descriptions are generic: no client names or results.
 * `services` lists the service slugs most relevant to each industry (shown on /industries).
 */
export const industries = [
  {
    slug: "financial-services",
    title: "Financial Services",
    icon: "bank",
    summary: "Secure, compliant platforms for banking, payments, insurance and microfinance.",
    services: ["cybersecurity", "software-engineering", "ai-data-automation"],
  },
  {
    slug: "healthcare",
    title: "Healthcare",
    icon: "heart",
    summary: "Patient data systems, connected devices and analytics that support better care.",
    services: ["ai-data-automation", "iot", "cybersecurity"],
  },
  {
    slug: "government",
    title: "Government & Public Sector",
    icon: "building",
    summary: "Digital public services and infrastructure that are reliable, secure and accessible.",
    services: ["digital-platforms", "digital-consulting", "cybersecurity"],
  },
  {
    slug: "education",
    title: "Education",
    icon: "graduation",
    summary: "Learning platforms, campus systems and data tools for schools and universities.",
    services: ["digital-platforms", "training", "cloud-devops"],
  },
  {
    slug: "energy",
    title: "Energy & Utilities",
    icon: "bolt",
    summary: "Monitoring, automation and analytics for generation, distribution and metering.",
    services: ["iot", "ai-data-automation", "cloud-devops"],
  },
  {
    slug: "manufacturing-logistics",
    title: "Manufacturing & Logistics",
    icon: "truck",
    summary: "Industrial IoT, supply chain visibility and automation across operations.",
    services: ["iot", "ai-data-automation", "software-engineering"],
  },
  {
    slug: "retail",
    title: "Retail & E-commerce",
    icon: "cart",
    summary: "Commerce platforms, integrations and customer data that help you sell and serve.",
    services: ["digital-platforms", "software-engineering", "bpo"],
  },
  {
    slug: "telecommunications",
    title: "Telecommunications",
    icon: "signal",
    summary: "Network monitoring, service platforms and data systems designed for scale.",
    services: ["cloud-devops", "ai-data-automation", "research-development"],
  },
];
