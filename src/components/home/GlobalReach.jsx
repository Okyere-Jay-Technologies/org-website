import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Icon from "@/components/ui/Icon";

/**
 * Where we work: the regions from site.regions (Company data). Visible text matters for search as
 * much as metadata, so the regions served are stated plainly on the homepage.
 */
export default function GlobalReach({ regions = [] }) {
  if (!regions.length) return null;
  return (
    <section className="ojt-section ojt-global" aria-labelledby="global-title">
      <div className="ojt-container">
        <SectionHeading
          id="global-title"
          eyebrow="Worldwide"
          title="A technology partner for Africa, Europe, Latin America and the US"
          lead="Headquartered in Accra, Ghana, we work with clients wherever they are: remote-first, in English, with working hours that overlap yours."
        />
        <ul className="ojt-global__list">
          {regions.map((region, index) => (
            <Reveal as="li" key={region.name} delay={(index % 4) * 70} className="ojt-card ojt-global__item">
              <span className="ojt-capability__icon">
                <Icon name="globe" size={22} />
              </span>
              <h3 className="ojt-global__name">{region.name}</h3>
              <p className="ojt-global__note">{region.note}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
