import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import PostCard from "@/components/ui/PostCard";
import Reveal from "@/components/ui/Reveal";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getPosts, pageProps } from "@/lib/content";
import { POST_CATEGORIES } from "@/data/posts";
import { useMemo, useState } from "react";

export default function BlogPage({ posts }) {
  const { site } = useSiteData();
  const samples = posts.some((post) => post.sample);
  const [filter, setFilter] = useState("All");
  // Known categories first (in their set order), then any other category an article uses.
  const categories = useMemo(() => {
    const used = new Set(posts.map((post) => post.category).filter(Boolean));
    return [...POST_CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !POST_CATEGORIES.includes(c))];
  }, [posts]);
  const visible = filter === "All" ? posts : posts.filter((post) => post.category === filter);

  return (
    <>
      <Seo title="Blog" path="/blog" description={`Articles and practical guidance on technology from ${site.name}.`} />
      <PageHero
        eyebrow="Blog"
        title="Insights and guidance"
        lead="Practical articles on data, software, cloud and security for teams planning their next step."
      >
        {samples && (
          <p className="ojt-notice">
            <Badge tone="sample">Sample articles</Badge> Our own articles are on the way. Until they are published,
            these samples show the topics we will cover.
          </p>
        )}
      </PageHero>

      <section className="ojt-section" aria-label="Articles">
        <div className="ojt-container">
          {categories.length > 1 && (
            <div className="ojt-filters" role="group" aria-label="Filter articles by category">
              {["All", ...categories].map((category) => (
                <button key={category} type="button" className="ojt-filters__btn" aria-pressed={filter === category} onClick={() => setFilter(category)}>
                  {category}
                </button>
              ))}
            </div>
          )}
          <p className="ojt-visually-hidden" aria-live="polite">{visible.length} articles shown</p>
          {visible.length > 0 ? (
            <ul className="ojt-post-grid">
              {visible.map((post, index) => (
                <Reveal as="li" key={post.slug} delay={(index % 3) * 80}>
                  <PostCard post={post} headingLevel={2} />
                </Reveal>
              ))}
            </ul>
          ) : (
            <p className="ojt-empty">No articles yet. Please check back soon.</p>
          )}
        </div>
      </section>

      <CTASection />
    </>
  );
}

export async function getStaticProps() {
  return pageProps({ posts: await getPosts() });
}
