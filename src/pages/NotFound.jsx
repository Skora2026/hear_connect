import { Link } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { CATEGORY_ORDER, categoryHref } from "../catalog.js";
import { useSite } from "../context/SiteContext.jsx";
import usePageMeta from "../usePageMeta.js";

export default function NotFound() {
  const { openConsultation } = useSite();
  usePageMeta(
    "Page not found",
    "This page is out of earshot. Browse the Hear Connect shop or contact the clinic.",
    null,
    { noindex: true }
  );

  return (
    <section className="section">
      <div className="wrap not-found">
        <span className="eyebrow">404</span>
        <h1>This page is out of earshot.</h1>
        <p>The link may be old, or the page has moved. Let us get you back on track.</p>

        <div className="not-found__actions">
          <Link className="button" to="/products">
            <Search size={16} aria-hidden="true" /> Shop all products
          </Link>
          <Link className="button button--ghost" to="/">
            Back home
          </Link>
        </div>

        <div className="not-found__links">
          {CATEGORY_ORDER.map((category) => (
            <Link key={category} to={categoryHref(category)}>
              {category} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ))}
          <button type="button" onClick={() => openConsultation("Hearing assessment & audiometry")}>
            Book a hearing test <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
