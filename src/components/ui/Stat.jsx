import Badge from "./Badge";
import CountUp from "./CountUp";

/**
 * A figure with a label. Example figures (placeholder: true) always carry a visible
 * "Placeholder figure" badge, and render nothing when the site setting hides them.
 */
export default function Stat({ value, label, placeholder = false, showPlaceholders = true, className = "" }) {
  if (placeholder && !showPlaceholders) return null;
  return (
    <div className={`ojt-stat ${className}`.trim()}>
      <span className="ojt-stat__value">
        <CountUp value={value} />
      </span>
      <span className="ojt-stat__label">{label}</span>
      {placeholder && <Badge tone="placeholder" className="ojt-stat__badge">Placeholder figure</Badge>}
    </div>
  );
}
