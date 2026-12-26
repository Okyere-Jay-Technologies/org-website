import Badge from "@/components/ui/Badge";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import PostCard from "@/components/ui/PostCard";
import Reveal from "@/components/ui/Reveal";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getPosts, pageProps } from "@/lib/content";

export default function BlogPage({ posts }) {
  const { site } = useSiteData();
  const samples = posts.some((post) => post.sample);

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
          {posts.length > 0 ? (
            <ul className="ojt-post-grid">
              {posts.map((post, index) => (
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
