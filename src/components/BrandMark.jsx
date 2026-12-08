/**
 * Hear Connect brand mark: ear outline, speech bubble and sound waves,
 * derived from the clinic logo. Colours come from the theme tokens so the
 * logo always stays in step with the site palette.
 */
export default function BrandMark({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 96 88"
      aria-hidden="true"
      focusable="false"
    >
      <g
        transform="translate(2 2) scale(3.2)"
        fill="none"
        stroke="var(--logo-blue)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0" />
        <path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4" />
      </g>

      <circle cx="42" cy="44" r="10.5" fill="var(--logo-orange)" />
      <path d="M46.5 51.5 54 60l-9.6-3.8z" fill="var(--logo-orange)" />

      <g
        fill="none"
        stroke="var(--logo-orange)"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M66 27c6.2 5.2 6.2 17.8 0 23" />
        <path d="M72.5 20c10.4 8.4 10.4 29.6 0 38" />
        <path d="M79 13c15.2 11.6 15.2 38.4 0 50" />
      </g>
    </svg>
  );
}
