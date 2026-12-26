import Link from "next/link";
import Icon from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";

const LINKS = [
  { label: "Leadership", href: "/leadership", icon: "target", text: "Meet the people who lead the company." },
  { label: "Impact", href: "/impact", icon: "heart", text: "Community, training and sustainability." },
  { label: "Gallery", href: "/gallery", icon: "layers", text: "Events, team and project images." },
  { label: "Partners", href: "/partners", icon: "handshake", text: "Technology partners and clients." },
  { label: "FAQ", href: "/faq", icon: "book", text: "Quick answers to common questions." },
  { label: "Careers", href: "/careers", icon: "graduation", text: "Open roles and life at the company." },
];

export default function CompanyStrip() {
  return (
    <section className="ojt-section ojt-section--surface ojt-company-strip" aria-labelledby="company-strip-title">
      <div className="ojt-container">
        <SectionHeading id="company-strip-title" eyebrow="Company" title="More from OKYERE JAY" />
        <ul className="ojt-company-links">
          {LINKS.map((item, index) => (
            <Reveal as="li" key={item.href} delay={(index % 3) * 70}>
              <Link href={item.href} className="ojt-card ojt-company-link">
                <span className="ojt-capability__icon">
                  <Icon name={item.icon} size={22} />
                </span>
                <strong className="ojt-company-link__label">{item.label}</strong>
                <p className="ojt-company-link__text">{item.text}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
