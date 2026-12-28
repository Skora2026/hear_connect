import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api, { apiError, mediaUrl, toArray } from "../api.js";
import { resolveServiceVisual } from "../clinicContent.js";

/**
 * Three featured clinic services in a single row, directly after the hero.
 * The full catalogue lives on the Services page.
 */
export default function ClinicServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .get("/services")
      .then(({ data }) => {
        if (!cancelled) setServices(toArray(data));
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load our services."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const featuredSlugs = [
    "comprehensive-hearing-assessment",
    "speech-language-assessment",
    "hearing-aid-fitting-programming",
  ];
  const featured = featuredSlugs
    .map((slug) => services.find((service) => service.slug === slug))
    .filter(Boolean);
  const shown = featured.length === 3 ? featured : services.slice(0, 3);

  return (
    <section className="section section--paper" aria-labelledby="home-services-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">What we treat</span>
            <h2 id="home-services-title">Start with what you are noticing.</h2>
          </div>
          <Link className="text-link" to="/services">
            All clinic services <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {loading && <p className="notice">Loading services…</p>}
        {error && <p className="notice notice--error">{error}</p>}

        {!loading && !error && services.length > 0 && (
          <div className="service-grid service-grid--home">
            {shown.map((service, index) => {
              const visual = resolveServiceVisual(service, index);
              const Icon = visual.icon;
              const stepNum = String(index + 1).padStart(2, "0");
              const highlight =
                String(service.highlights || "").split(/\r?\n/).filter(Boolean)[0] || visual.highlight;

              return (
                <Link className="service-card" key={service.id} to={`/services/${service.slug}`}>
                  <img
                    className="service-card__bg"
                    src={service.image ? mediaUrl(service.image) : visual.image}
                    alt=""
                    loading="lazy"
                    width={1400}
                    height={1050}
                  />

                  <div className="service-card__scrim" aria-hidden="true" />
                  <div className="service-card__hover-grad" aria-hidden="true" />

                  <div className="service-card__top">
                    <h2>{service.title}</h2>
                    <span className="service-card__badge" aria-hidden="true">
                      <Icon size={16} strokeWidth={1.75} />
                      <small>{stepNum}</small>
                    </span>
                  </div>

                  <div className="service-card__panel">
                    <span className="service-card__kicker">
                      {service.category || visual.kicker}
                    </span>
                    <div className="service-card__summary">
                      <strong>{highlight}</strong>
                      <p>{service.summary || service.description}</p>
                    </div>
                    <div className="service-card__foot">
                      <span className="service-card__meta">{service.price_note || visual.metaLine}</span>
                      <span className="service-card__more">
                        Explore service <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
