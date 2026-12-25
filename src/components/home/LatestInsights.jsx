import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import { insights } from "@/data/insights";

/** Latest articles. Renders nothing until real insights exist. */
export default function LatestInsights() {
  if (insights.length === 0) return null;

  return (
    <section className="ojt-section ojt-insights" aria-labelledby="insights-title">
      <div className="ojt-container">
        <SectionHeading id="insights-title" eyebrow="Insights" title="Latest thinking" />
        <ul className="ojt-insights__grid">
          {insights.slice(0, 3).map((post, index) => (
            <Reveal as="li" key={post.slug} delay={index * 80}>
              <Link href={`/insights/${post.slug}`} className="ojt-card ojt-insight">
                <p className="ojt-project__category">{post.category}</p>
                <h3 className="ojt-insight__title">{post.title}</h3>
                <p>{post.summary}</p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
