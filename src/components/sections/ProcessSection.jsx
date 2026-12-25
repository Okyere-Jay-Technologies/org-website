import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { process } from "@/data/company";

export default function ProcessSection({
  id = "process",
  title = "How we deliver",
  lead = "A clear, repeatable process keeps projects predictable, from the first conversation to long-term support.",
}) {
  return (
    <section className="ojt-section ojt-section--surface ojt-process" id={id} aria-labelledby={`${id}-title`}>
      <div className="ojt-container">
        <SectionHeading id={`${id}-title`} eyebrow="Our process" title={title} lead={lead} />
        <ol className="ojt-process__steps">
          {process.map((step, index) => (
            <Reveal as="li" key={step.title} className="ojt-process__step" delay={(index % 3) * 90}>
              <span className="ojt-process__num" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="ojt-process__title">{step.title}</h3>
              <p>{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
