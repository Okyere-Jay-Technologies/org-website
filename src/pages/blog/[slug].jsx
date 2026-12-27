import Image from "next/image";
import Blocks from "@/components/ui/Blocks";
import CTASection from "@/components/ui/CTASection";
import PageHero from "@/components/ui/PageHero";
import PostCard, { PostMeta, postHref } from "@/components/ui/PostCard";
import Reveal from "@/components/ui/Reveal";
import SectionHeading from "@/components/ui/SectionHeading";
import Seo from "@/components/ui/Seo";
import { useSiteData } from "@/components/layout/SiteData";
import { getPost, getPosts, pageProps } from "@/lib/content";

/** Structured data for real posts only; samples are noindex and get none. */
function articleJsonLd(post, site) {
  const absolute = (value) => new URL(value, site.url).toString();
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    image: post.image ? absolute(post.image.src) : undefined,
    datePublished: post.date ?? undefined,
    author: { "@type": post.author ? "Person" : "Organization", name: post.author ?? site.name },
    publisher: { "@type": "Organization", name: site.name, logo: absolute("/brand/logo-mark.png") },
    mainEntityOfPage: absolute(postHref(post.slug)),
  };
}

export default function PostPage({ post }) {
  const { site } = useSiteData();

  return (
    <>
      <Seo
        title={post.sample ? `${post.title} (sample)` : post.title}
        path={postHref(post.slug)}
        description={post.summary}
        image={post.image?.src}
        type="article"
        noindex={post.sample}
        jsonLd={post.sample ? null : articleJsonLd(post, site)}
      />
      <PageHero eyebrow={post.category} title={post.title} lead={post.summary} crumbs={[{ label: "Blog", href: "/blog" }]}>
        <PostMeta post={post} />
        {post.sample && (
          <p className="ojt-notice">
            This is a sample article with general guidance. Our own articles will replace it once they are published.
          </p>
        )}
      </PageHero>

      <article className="ojt-section" aria-labelledby="page-title">
        <div className="ojt-container ojt-article">
          {post.image && (
            <div className="ojt-article__media">
              <Image
                src={post.image.src}
                unoptimized={post.image.unoptimized}
                width={post.image.width}
                height={post.image.height}
                alt={post.image.alt}
                // Fetched first without a <link rel=preload>: a preload's size can differ from the one
                // the browser finally picks, which wastes a download and logs a console warning.
                loading="eager"
                fetchPriority="high"
                sizes="(min-width: 1360px) 1280px, 100vw"
              />
            </div>
          )}
          <Blocks blocks={post.body} />
        </div>
      </article>

      {post.otherPosts.length > 0 && (
        <section className="ojt-section ojt-section--surface" aria-labelledby="more-posts-title">
          <div className="ojt-container">
            <SectionHeading id="more-posts-title" eyebrow="Keep reading" title="More articles" />
            <ul className="ojt-post-grid">
              {post.otherPosts.map((other, index) => (
                <Reveal as="li" key={other.slug} delay={index * 80}>
                  <PostCard post={other} />
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CTASection />
    </>
  );
}

export async function getStaticPaths() {
  const posts = await getPosts();
  return { paths: posts.map((post) => ({ params: { slug: post.slug } })), fallback: "blocking" }; // pages added in the admin after a deploy render on first visit
}

export async function getStaticProps({ params }) {
  const post = await getPost(params.slug);
  if (!post) return { notFound: true, revalidate: 60 }; // a slug created later is found within a minute
  return pageProps({ post });
}
