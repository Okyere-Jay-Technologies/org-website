import Button from "@/components/ui/Button";
import PostCard from "@/components/ui/PostCard";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";

/** Latest articles. Renders nothing until posts exist. */
export default function LatestInsights({ posts, moreHref = null }) {
  if (!posts || posts.length === 0) return null;
  const samples = posts.some((post) => post.sample);

  return (
    <section className="ojt-section ojt-insights" id="blog" aria-labelledby="insights-title">
      <div className="ojt-container">
        <SectionHeading
          id="insights-title"
          eyebrow="Blog"
          title="Latest thinking"
          lead={samples ? "Our own articles are on the way. These samples show the topics we will cover." : undefined}
        />
        <ul className="ojt-post-grid">
          {posts.slice(0, 3).map((post, index) => (
            <Reveal as="li" key={post.slug} delay={index * 80}>
              <PostCard post={post} />
            </Reveal>
          ))}
        </ul>
        {moreHref && (
          <div className="ojt-section__more">
            <Button href={moreHref} variant="secondary">
              Read the blog
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
