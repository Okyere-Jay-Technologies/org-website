/**
 * Layout for legal documents (Privacy Policy, Terms): plain-language summary, a table of
 * contents (sticky on wide screens) and numbered, linkable sections.
 *
 * sections: [{ id, title, body }] where body is JSX.
 */
export default function LegalDocument({ updated, summary, sections, label }) {
  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(updated));
  const list = (
    <ol>
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`}>
            <span className="ojt-legal-doc__num">{i + 1}.</span> {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <section className="ojt-section" aria-label={label}>
      <div className="ojt-container ojt-legal-doc">
        {/* Phones/tablets: collapsible contents so the text starts near the top. */}
        <details className="ojt-legal-doc__toc ojt-legal-doc__toc--compact">
          <summary className="ojt-legal-doc__toc-title">On this page ({sections.length} sections)</summary>
          {list}
        </details>
        {/* Wide screens: contents column that stays in view while reading. */}
        <nav className="ojt-legal-doc__toc ojt-legal-doc__toc--wide" aria-label="On this page">
          <p className="ojt-legal-doc__toc-title">On this page</p>
          {list}
        </nav>

        <div className="ojt-prose ojt-legal">
          <p className="ojt-legal__meta">
            Effective and last updated: <time dateTime={updated}>{date}</time>
          </p>

          {summary && (
            <aside className="ojt-legal-doc__summary" aria-label="Summary">
              <h2>The short version</h2>
              {summary}
              <p className="ojt-legal-doc__summary-note">
                This summary is for convenience. The full text below is what applies.
              </p>
            </aside>
          )}

          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="ojt-legal-doc__section" aria-labelledby={`${s.id}-title`}>
              <h2 id={`${s.id}-title`}>
                <span className="ojt-legal-doc__num">{i + 1}.</span> {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
