# Copy from the `main` branch

Text from the earlier company site on `main` (commits after `209dcc5`), kept for reference.
The rebuild reused what was confirmed and rewrote it; nothing here is published as-is.

## Used in the rebuild (rewritten)

- Tagline: "Engineering The Future". Now used as `site.tagline` and the hero eyebrow.
- "We build the backbone of modern digital business". Now the homepage intro heading.
- Meta description: "Premium software engineering, cloud architecture, and cybersecurity solutions for modern enterprises."
- Engineering process (`DigitalAgencyWorkflow.jsx`): Architecture Design, System Development,
  CI/CD Pipeline, Security Auditing, Scalable Deployment, Continuous Monitoring.
  Now the six-step process in `src/data/company.js`, with a Discover step added and
  CI/CD folded into Build and Deploy.
- R&D focus on zero-knowledge proofs and applied cryptography. Now part of Emerging Tech & R&D.
- Contact details: phone +233 591 518 686, address Lower Mccarthy Hills Avenue, Accra, Ghana - 00233.
  The email changed to hello@okyerejayconsult.tech.

## Service copy on `main` (Service1.jsx)

| Service | Description on main |
|---|---|
| Cloud Computing & Infrastructure | We engineer highly scalable, fault-tolerant cloud architectures designed to handle millions of concurrent users. Our team specializes in container orchestration, microservices, and multi-cloud strategies to ensure your applications remain robust and reliable under any load. |
| Full-Stack Software Engineering | Our engineering team builds enterprise-grade web and mobile applications using modern frameworks. We focus on clean architecture, high-performance rendering, and seamless user experiences tailored for scaling technology companies. |
| Cybersecurity & Compliance | Security is built into everything we do. We provide zero-trust network architectures, advanced penetration testing, and compliance-ready infrastructure to protect your most critical assets against modern threats. |
| Blockchain & Web3 Development | We pioneer decentralized solutions with secure smart contracts, DeFi protocols, and robust blockchain nodes. Our deep understanding of cryptography ensures your Web3 applications are safe, efficient, and future-proof. |
| DevOps & Site Reliability Engineering | Accelerate your delivery with automated CI/CD pipelines, infrastructure as code, and comprehensive observability. Our Site Reliability Engineers ensure your systems are always available and recover instantly from failures. |
| Advanced Research & Development | Pushing the boundaries of technology, our R&D lab explores AI integrations, predictive analytics, and next-generation algorithms. We translate cutting-edge research into production-ready innovations for your business. |

Homepage R&D text (`DigitalAgencyService.jsx`): "We specialize in pioneering the next generation of digital
infrastructure through advanced Research & Development. Our core focus is on Zero-Knowledge (ZK) proofs
and applied cryptography, where we transform complex theoretical concepts into secure, production-ready
solutions."

## Do not publish without verification

These appeared on `main` but are unverified or invented. The rebuild's tests (`tests/banned.mjs`)
fail if any of them reappear.

- Counters: "10+ Enterprise Systems Built", "99% Uptime Guaranteed", "50+ Senior Engineers",
  "5M+ Data Points Processed Daily", "99.99% uptime guarantee across all infrastructure".
- Testimonials: Michael Chen (CTO, FinTech Innovators), Elena Rodriguez (Founder, BlockChain Nexus),
  David Kim (VP of Engineering, CloudScale), including "a 500% increase in traffic without a single outage".
- Team: Sarah Jenkins, David Chen, Maya Patel, and inconsistent roles for John Okyere.
  John Okyere is confirmed as CEO.
- Portfolio with dates: Global FinTech Infrastructure (April 2023), AI Data Pipeline (September 2023),
  Enterprise Cloud Migration (January 2024), Zero-Trust Security Architecture (March 2024),
  High-Frequency Trading Network (May 2024), Predictive Analytics Engine (July 2024),
  Web3 DeFi Protocol (October 2024).
- Blog post titles with dates, with no articles behind them.
- "SOC2 Compliance", "We are happy to work with global largest brands" (above tech-vendor logos).
- "OKYERE JAY TECHNOLOGIES INC." (the company name has no "INC.").
- Email hello@okyerejaytechnologies.xyz (replaced).
- Business hours "07:00 AM - 06:30 PM, Monday - Friday". Kept in `src/data/site.js` with
  `verified: false` and hidden until confirmed.

## Files in this folder

- `images/`: 15 of the 34 AI-generated 3D images from `main`, at their original paths. Two of them
  (`about/1/about_tech_2.png`, `story/story_tech_3.png`) are now sources for the Digital Platforms and
  BPO service images; the other 13 are unused. The 19 used ones are converted to WebP by `scripts/optimize-images.mjs`
  (see `scripts/image-manifest.mjs`).
- `scripts/`: `update_service.js` and `fix_service1.js`, one-off scripts that rewrote
  `Service1.jsx` on `main`. Already applied there; kept for history only.
