/**
 * Hear Connect emblem for the header and footer, using the standalone transparent
 * mark so the clinic name sits beside it in site typography; the full stacked
 * lockup is used untouched on the About page.
 */
export default function BrandLogo() {
  return (
    <span className="brand__mark" aria-hidden="true">
      <img
        src="/media/brand/hear-connect-emblem.webp"
        alt=""
        width="337"
        height="320"
        decoding="async"
      />
    </span>
  );
}
