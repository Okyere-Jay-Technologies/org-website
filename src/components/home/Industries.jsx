import Icon from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

export default function Industries({ industries, moreHref = null }) {
  return (
    <section className="ojt-section ojt-section--surface ojt-industries" id="industries" aria-labelledby="industries-title">
      <div className="ojt-container">
        <SectionHeading
          id="industries-title"
          eyebrow="Industries"
          title="Industries we serve"
          lead="Every sector has its own rules, risks and pace. We adapt our approach to yours."
        />
        <ul className="ojt-industries__grid">
          {industries.map((industry, index) => (
            <Reveal as="li" key={industry.slug} className="ojt-industry" delay={(index % 4) * 70}>
              <span className="ojt-industry__icon">
                <Icon name={industry.icon} size={24} />
              </span>
              <h3 className="ojt-industry__title">{industry.title}</h3>
              <p className="ojt-industry__text">{industry.summary}</p>
            </Reveal>
          ))}
        </ul>
        {moreHref && (
          <div className="ojt-section__more">
            <Button href={moreHref} variant="secondary">
              Explore industries
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
