/**
 * Small label. Use tone="sample" for sample projects and tone="placeholder"
 * for content awaiting real company details, so visitors are never misled.
 */
const LABELS = { sample: "Sample project", placeholder: "Placeholder" };

export default function Badge({ tone = "neutral", children, className = "" }) {
  return <span className={`ojt-badge ojt-badge--${tone} ${className}`.trim()}>{children ?? LABELS[tone]}</span>;
}
