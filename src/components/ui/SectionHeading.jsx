import Reveal from "./Reveal";

/** Eyebrow, heading and optional lead paragraph for a page section. */
export default function SectionHeading({
  eyebrow,
  title,
  lead,
  id,
  as: Heading = "h2",
  align = "start",
  className = "",
  children,
}) {
  return (
    <Reveal className={`ojt-heading ojt-heading--${align} ${className}`.trim()}>
      {eyebrow && <p className="ojt-eyebrow">{eyebrow}</p>}
      <Heading className="ojt-heading__title" id={id}>
        {title}
      </Heading>
      {lead && <p className="ojt-heading__lead">{lead}</p>}
      {children}
    </Reveal>
  );
}
