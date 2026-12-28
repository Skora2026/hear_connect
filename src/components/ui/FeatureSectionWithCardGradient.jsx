import { useId } from "react";
import { Link } from "react-router-dom";

/* Orange tints taken from the logo mark, lightest to deepest. */
export const CARD_TINTS = [
  "#fff0e1",
  "#ffe6cf",
  "#ffdbbc",
  "#ffd0a9",
  "#ffc496",
  "#ffb883",
];

const SQUARES = [
  [7, 4],
  [8, 2],
  [9, 5],
  [7, 1],
  [10, 3],
];

export function GridPattern({
  width = 20,
  height = 20,
  x = "-12",
  y = "4",
  squares = SQUARES,
  className,
}) {
  const patternId = useId();

  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern
          id={patternId}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          x={x}
          y={y}
        >
          <path d={`M.5 ${height}V.5H${width}`} fill="none" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${patternId})`} />
      <svg x={x} y={y} style={{ overflow: "visible" }}>
        {squares.map(([sx, sy]) => (
          <rect
            strokeWidth="0"
            key={`${sx}-${sy}`}
            width={width + 1}
            height={height + 1}
            x={sx * width}
            y={sy * height}
          />
        ))}
      </svg>
    </svg>
  );
}

/**
 * Grid of tinted gradient cards.
 * items: [{ key, title, description, meta, action, eyebrow, emphasis, to }]
 * `to` makes the card a router link, `href` a plain link, none an article.
 */
export function FeatureSectionWithCardGradient({ items, columns = 3, className = "" }) {
  return (
    <div
      className={`feature-grid${className ? ` ${className}` : ""}`}
      style={{ "--feature-cols": columns }}
    >
      {items.map((item, index) => {
        const Tag = item.to ? Link : item.href ? "a" : "article";
        const linkProps = item.to
          ? { to: item.to }
          : item.href
            ? {
                href: item.href,
                ...(item.external ? { target: "_blank", rel: "noreferrer" } : {}),
              }
            : {};

        return (
          <Tag
            key={item.key || item.title}
            className={`feature-grid__card${item.emphasis ? " feature-grid__card--lead" : ""}`}
            style={{ "--card-tint": CARD_TINTS[index % CARD_TINTS.length] }}
            {...linkProps}
          >
            <span className="feature-grid__pattern">
              <GridPattern className="feature-grid__pattern-svg" />
            </span>

            <span className="feature-grid__body">
              {item.eyebrow && <span className="feature-grid__eyebrow">{item.eyebrow}</span>}
              <span className="feature-grid__title">{item.title}</span>
              {item.description && (
                <span className="feature-grid__text">{item.description}</span>
              )}
              {item.meta && <span className="feature-grid__meta">{item.meta}</span>}
              {item.action && <span className="feature-grid__action">{item.action}</span>}
            </span>
          </Tag>
        );
      })}
    </div>
  );
}

export default FeatureSectionWithCardGradient;
