/**
 * Service categories, in menu order. All are confirmed company offerings.
 * Copy describes capabilities and outcomes only: no client names, statistics or guarantees.
 * Old slugs (ai-data, consulting, emerging-tech) redirect in next.config.js.
 */
export const services = [
  {
    slug: "ai-data-automation",
    title: "AI, Data & Intelligent Automation",
    shortTitle: "AI, Data & Automation",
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
      "Business Process Automation",
      "Business Intelligence",
      "Data Engineering and Analytics",
      "Predictive Analytics",
      "Computer Vision",
      "Natural Language Processing",
    ],
    related: ["software-engineering", "digital-platforms", "iot"],
  },
  {
    slug: "software-engineering",
    title: "Software Engineering",
    icon: "code",
    summary:
      "Custom web, mobile and enterprise software, designed around how your organization works and built to grow with it.",
    intro:
      "We design and build software that fits your processes instead of forcing you to fit the tool. We focus on clean architecture, dependable delivery and code your team can maintain, and we modernize legacy systems without stopping the business.",
    capabilities: [
      "Custom Software Development",
      "Web Application Development",
      "Mobile Application Development",
      "Enterprise Software Solutions",
      "API Development and Integration",
      "Legacy System Modernization",
    ],
    related: ["digital-platforms", "cloud-devops", "ai-data-automation"],
  },
  {
    slug: "digital-platforms",
    title: "Digital Platforms & Product Development",
    shortTitle: "Digital Platforms",
    icon: "platform",
    summary:
      "From first idea to a product people use: discovery, design and delivery of SaaS products, portals and marketplaces.",
    intro:
      "We help founders and organizations turn an idea into a working digital product. We start with discovery and user research, prove the idea with a focused first version, and then grow it into a reliable platform with the analytics and operations it needs.",
    capabilities: [
      "Product Discovery and Strategy",
      "UX Research and Product Design",
      "MVP Development",
      "SaaS Product Development",
      "Customer and Partner Portals",
      "Marketplaces and E-commerce Platforms",
      "Payments and Platform Integrations",
    ],
    related: ["software-engineering", "cloud-devops", "digital-consulting"],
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
    related: ["cybersecurity", "software-engineering", "digital-platforms"],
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
    related: ["cloud-devops", "digital-consulting", "training"],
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
    related: ["ai-data-automation", "research-development", "cloud-devops"],
  },
  {
    slug: "digital-consulting",
    title: "Digital Consulting",
    icon: "compass",
    summary:
      "Independent technology advice and hands-on delivery that connect your strategy, processes and systems.",
    intro:
      "We help leadership teams decide what to build, buy or retire, and then we stay to make it happen. Our consultants map processes, design target architectures and lead digital transformation, implementation and integration through to adoption.",
    capabilities: [
      "IT Strategy and Consulting",
      "Digital Transformation",
      "Technology Advisory",
      "Enterprise Architecture",
      "Process Mapping and Improvement",
      "Technology Implementation and Integration",
    ],
    related: ["digital-platforms", "cybersecurity", "training"],
  },
  {
    slug: "training",
    title: "Tech Training Programs & Capacity Building",
    shortTitle: "Training & Capacity Building",
    icon: "book",
    summary:
      "Practical technology training for teams and individuals, from digital literacy to advanced engineering skills.",
    intro:
      "Technology only creates progress when people can use it with confidence. We design and deliver training programs for organizations, institutions and individuals, from short workshops to structured bootcamps, built around hands-on practice and real tools.",
    capabilities: [
      "Corporate Upskilling Programs",
      "Technical Bootcamps",
      "Short Courses and Workshops",
      "Digital Literacy Training",
      "Cybersecurity Awareness Training",
      "Institutional Capacity Building",
      "Curriculum and Program Design",
    ],
    related: ["digital-consulting", "cybersecurity", "ai-data-automation"],
  },
  {
    slug: "bpo",
    title: "BPO Services",
    icon: "headset",
    summary:
      "Reliable business process outsourcing: customer support, back-office processing, data services and IT helpdesk.",
    intro:
      "We take on repeatable business processes so your team can focus on core work. We combine trained staff, clear service levels and the right tools, and we look for chances to automate as the process matures.",
    capabilities: [
      "Customer Support Services",
      "Back-Office Processing",
      "Data Entry and Data Processing",
      "Document Digitization",
      "IT Helpdesk and Technical Support",
      "Process Automation for Outsourced Work",
    ],
    related: ["ai-data-automation", "digital-consulting", "software-engineering"],
  },
  {
    slug: "research-development",
    title: "Research & Development",
    shortTitle: "R&D",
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
      "Prototyping and Innovation Programs",
    ],
    related: ["iot", "ai-data-automation", "cybersecurity"],
  },
];

/** Slugs of the earlier categories and the page that replaced each one. */
export const RENAMED_SERVICES = {
  "ai-data": "ai-data-automation",
  consulting: "digital-consulting",
  "emerging-tech": "research-development",
};

export const serviceBySlug = (slug) => services.find((service) => service.slug === slug) ?? null;

export const serviceHref = (slug) => `/services/${slug}`;

/** Generated by scripts/optimize-images.mjs (services/<slug>.webp). */
export const serviceImage = (slug) => `/images/services/${slug}.webp`;
