import Icon from "./Icon";

/**
 * Dashed tile that stands in for content the company has not supplied yet
 * (a logo, a photo). It says what belongs there, so nobody mistakes it for real content.
 */
export default function PlaceholderTile({ label, icon = "spark", className = "", ratio }) {
  return (
    <span className={`ojt-placeholder ${className}`.trim()} style={ratio ? { aspectRatio: ratio } : undefined}>
      <Icon name={icon} size={20} />
      <span className="ojt-placeholder__label">{label}</span>
    </span>
  );
}
