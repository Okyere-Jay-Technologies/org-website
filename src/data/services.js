/**
 * Service categories. All seven are confirmed as delivered by the company.
 * Copy describes capabilities and outcomes only: no client names, statistics or guarantees.
 * Phase 4 adds the detail fields (problems, solutions, applications, benefits, FAQ).
 */
export const services = [
  {
    slug: "software-engineering",
    title: "Software Engineering",
    icon: "code",
    summary:
      "Custom web, mobile and enterprise software, designed around how your organization works and built to grow with it.",
    intro:
      "We design and build software that fits your processes instead of forcing you to fit the tool. From a first product to a platform that serves thousands of users, we focus on clean architecture, dependable delivery and code your team can maintain.",
    capabilities: [
      "Custom Software Development",
      "Web Application Development",
      "Mobile Application Development",
      "Enterprise Software Solutions",
      "API Development and Integration",
      "SaaS Product Development",
      "Legacy System Modernization",
    ],
    related: ["cloud-devops", "ai-data", "consulting"],
  },
  {
    slug: "ai-data",
    title: "AI & Data",
    icon: "ai",
    summary:
      "Turn data into decisions and automate the work that slows teams down, with AI that is practical, measurable and responsibly deployed.",
    intro:
      "We help organizations put their data to work. That starts with reliable data pipelines and reporting, and extends to machine learning, generative AI and intelligent agents that automate real tasks inside your existing systems.",
    capabilities: [
      "Artificial Intelligence Solutions",
      "Machine Learning",
      "Generative AI",
      "AI Automation and Intelligent Agents",
      "Business Intelligence",
      "Data Engineering and Analytics",
      "Predictive Analytics",
      "Computer Vision",
      "Natural Language Processing",
    ],
    related: ["software-engineering", "cloud-devops", "iot"],
  },
  {
    slug: "cloud-devops",
    title: "Cloud & DevOps",
    icon: "cloud",
    summary:
      "Cloud architecture, migration and delivery pipelines that keep your systems secure, observable and ready to scale.",
    intro:
      "We architect cloud environments, move existing workloads safely, and automate how software is built, tested and released. The result is infrastructure that is easier to operate and releases that are faster and less risky.",
    capabilities: [
      "Cloud Solutions and Architecture",
      "Cloud Migration",
      "DevOps and CI/CD",
      "Infrastructure Management",
      "System Integration",
      "Scalable Enterprise Infrastructure",
    ],
    related: ["cybersecurity", "software-engineering", "consulting"],
  },
  {
    slug: "cybersecurity",
    title: "Cybersecurity",
    icon: "shield",
    summary:
      "Security built in from the start: assessments, protection and compliance that reduce risk without slowing the business down.",
    intro:
      "We assess where you are exposed, fix what matters most and build security into your infrastructure, applications and access controls. We also help you meet data protection and compliance obligations with practical, documented controls.",
    capabilities: [
      "Cybersecurity Consulting",
      "Security Assessments",
      "Infrastructure Security",
      "Application Security",
      "Identity and Access Management",
      "Data Protection and Compliance",
    ],
    related: ["cloud-devops", "consulting", "software-engineering"],
  },
  {
    slug: "iot",
    title: "IoT & Connected Systems",
    icon: "iot",
    summary:
      "Connect devices, sensors and buildings to the software that runs your operations, with real-time visibility and control.",
    intro:
      "We connect the physical world to your digital systems. We design sensor networks and smart devices, integrate them with cloud platforms, and build the dashboards and automation that turn live readings into action.",
    capabilities: [
      "Internet of Things (IoT) Solutions",
      "Smart Devices and Connected Systems",
      "Industrial IoT",
      "IoT Infrastructure and Integration",
      "Smart Buildings and Smart Cities",
      "Sensor Networks",
      "Real-Time Monitoring and Automation",
    ],
    related: ["ai-data", "emerging-tech", "cloud-devops"],
  },
  {
    slug: "consulting",
    title: "Digital Transformation & Consulting",
    shortTitle: "Consulting",
    icon: "compass",
    summary:
      "Independent technology advice and hands-on delivery that connect your strategy, processes and systems.",
    intro:
      "We help leadership teams decide what to build, buy or retire, and then we stay to make it happen. Our consultants map processes, design target architectures and lead implementation and integration through to adoption.",
    capabilities: [
      "IT Strategy and Consulting",
      "Digital Transformation",
      "Technology Advisory",
      "Business Process Automation",
      "Enterprise Architecture",
      "Technology Implementation and Integration",
    ],
    related: ["software-engineering", "cybersecurity", "ai-data"],
  },
  {
    slug: "emerging-tech",
    title: "Emerging Tech & R&D",
    shortTitle: "Emerging Tech",
    icon: "flask",
    summary:
      "Research and development in blockchain, applied cryptography, robotics and embedded systems, taken from prototype to production.",
    intro:
      "Our research work focuses on technologies that are close to practical use. That includes blockchain and zero-knowledge proofs for privacy-preserving systems, robotics and embedded devices, and digital twins that model real assets. We turn promising ideas into tested prototypes and production-ready solutions.",
    capabilities: [
      "Blockchain Solutions",
      "Zero-Knowledge Proofs and Applied Cryptography",
      "Robotics and Automation",
      "Embedded Systems",
      "Smart Infrastructure",
      "Digital Twins",
      "Research, Development and Innovation",
    ],
    related: ["iot", "ai-data", "cybersecurity"],
  },
];

export const serviceBySlug = (slug) => services.find((service) => service.slug === slug) ?? null;

export const serviceHref = (slug) => `/services/${slug}`;

/** Generated by scripts/optimize-images.mjs (services/<slug>.webp). */
export const serviceImage = (slug) => `/images/services/${slug}.webp`;
