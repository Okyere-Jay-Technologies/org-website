import Image from "next/image";
import Link from "next/link";
import Badge from "./Badge";

export const postHref = (slug) => `/blog/${slug}`;

/** Formats a YYYY-MM-DD date for display, in UTC so the day never shifts. */
export function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

/** Date (or "Sample article") and reading time. */
export function PostMeta({ post }) {
  return (
    <p className="ojt-post-meta">
      {post.sample ? <Badge tone="sample">Sample article</Badge> : post.date && <time dateTime={post.date}>{formatDate(post.date)}</time>}
      <span>{post.readingMinutes} min read</span>
    </p>
  );
}

/** Post summary card. The title link covers the whole card. */
export default function PostCard({ post, headingLevel = 3, showImage = true }) {
  const Heading = `h${headingLevel}`;
  return (
    <article className="ojt-post-card" aria-labelledby={`post-${post.slug}`}>
      {showImage && post.image && (
        <div className="ojt-post-card__media">
          <Image
            src={post.image.src}
            unoptimized={post.image.unoptimized}
            width={post.image.width}
            height={post.image.height}
            alt={post.image.alt}
            sizes="(min-width: 1100px) 400px, (min-width: 768px) 50vw, 100vw"
          />
        </div>
      )}
      <div className="ojt-post-card__body">
        <p className="ojt-project__category">{post.category}</p>
        <Heading id={`post-${post.slug}`} className="ojt-post-card__title">
          <Link href={postHref(post.slug)} className="ojt-post-card__link">
            {post.title}
          </Link>
        </Heading>
        <p className="ojt-post-card__text">{post.summary}</p>
        <PostMeta post={post} />
      </div>
    </article>
  );
}
