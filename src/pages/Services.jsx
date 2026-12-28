import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Phone } from "lucide-react";
import api, { apiError, mediaUrl, toArray } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";
import { resolveServiceVisual, VISIT_STEPS } from "../clinicContent.js";
import usePageMeta from "../usePageMeta.js";

export default function Services() {
  usePageMeta(
    "Services",
    "Hearing assessment and audiometry, speech and language therapy, hearing aid fitting and repair, plus tinnitus and ear care at Hear Connect Speech & Hearing Clinic, Greater Noida West."
  );

  const { settings, openConsultation } = useSite();
  const contact = resolveClinicContact(settings);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");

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

  const categories = useMemo(() => {
    const seen = new Set();
    services.forEach((service) => {
      if (service.category) seen.add(service.category);
    });
    return ["All", ...seen];
  }, [services]);

  const visible = useMemo(
    () =>
      category === "All"
        ? services
        : services.filter((service) => service.category === category),
    [services, category]
  );

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Services</span>
          </div>
          <span className="eyebrow">Services</span>
          <h1>Hearing, speech and ear care — all under one plan.</h1>
          <p>
            Every service starts with an assessment and ends with a written plan you can share with
            your family, school or doctor. All consultation and therapy charges are billed in Indian
            Rupees (INR) and confirmed transparently before scheduling — no hidden packages.
          </p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">In-clinic care</span>
              <h2>Diagnostic audiology, speech therapy &amp; fitting.</h2>
            </div>
            <button
              className="text-link"
              type="button"
              onClick={() => openConsultation("Hearing assessment & audiometry")}
            >
              Book an assessment <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          {loading && <p className="notice">Loading services…</p>}
          {error && <p className="notice notice--error">{error}</p>}

          {!loading && !error && services.length === 0 && (
            <p className="notice">
              Our service list is being updated. Please call us on {contact.phone} in the meantime.
            </p>
          )}

          {!loading && !error && services.length > 0 && (
            <>
              {categories.length > 2 && (
                <div className="content-filters" role="group" aria-label="Filter services">
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={category === item ? "is-active" : ""}
                      aria-pressed={category === item}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}

              <div className="content-grid">
                {visible.map((service, index) => {
                  const visual = resolveServiceVisual(service, index);
                  const image = service.image ? mediaUrl(service.image) : visual.image;

                  return (
                    <Link
                      className="content-card content-card--service"
                      key={service.id}
                      to={`/services/${service.slug}`}
                    >
                      <div className="content-card__media">
                        <img
                          src={image}
                          alt={service.image_alt || service.title}
                          loading="lazy"
                          width={1400}
                          height={1050}
                        />
                        <span className="content-card__badge">
                          {service.category || visual.kicker}
                        </span>
                      </div>
                      <div className="content-card__body">
                        <h3 className="content-card__title">{service.title}</h3>
                        <p className="content-card__text">
                          {service.summary || service.description}
                        </p>
                        <div className="content-card__foot">
                          <span className="content-card__meta">
                            {service.price_note || visual.metaLine}
                          </span>
                          <span className="content-card__more">
                            View service <ArrowRight size={14} aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="section section--ink section--beam-glass">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow--light">What to expect</span>
              <h2>How a visit at Hear Connect works.</h2>
            </div>
            <button
              className="text-link"
              type="button"
              onClick={() => openConsultation("Hearing assessment & audiometry")}
            >
              Book a first visit <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <ol className="step-list step-list--wide">
            {VISIT_STEPS.map((step, index) => (
              <li key={step.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <ul className="services-checklist">
            <li>
              <Check size={15} aria-hidden="true" /> Reports shared in plain language
            </li>
            <li>
              <Check size={15} aria-hidden="true" /> Home plans after every visit
            </li>
            <li>
              <Check size={15} aria-hidden="true" /> Same-week appointments
            </li>
          </ul>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap services-split">
          <div className="services-split__copy">
            <span className="eyebrow">Care continuity</span>
            <h2>Built around your audiogram — not a sales target.</h2>
            <p>
              Whether you come in for pure-tone audiometry, paediatric speech therapy, or a hearing
              aid fitting, you leave with clear findings and one clinical team handling every review
              and repair.
            </p>
            <ul className="check-list">
              <li>
                <Check size={15} aria-hidden="true" /> Audiologists and speech-language pathologists
                under one roof
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Printed audiogram and home plan after every
                assessment
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Hearing aids fitted and serviced in house
              </li>
            </ul>
            <Link className="button button--ghost" to="/products">
              Shop the range <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <aside className="services-triage">
            <span className="eyebrow eyebrow--light">Not sure what to book?</span>
            <h3>Tell us the symptom. We will pick the appointment.</h3>
            <p>
              Call or message the clinic and describe what you are noticing — missed conversations,
              ringing, or a child not speaking yet — and our team will schedule the right slot.
            </p>
            <div className="brand-band__tags">
              <span>Audiometry</span>
              <span>Speech Therapy</span>
              <span>Flex:trial</span>
            </div>
            <div className="services-triage__actions">
              <a className="button button--light" href={contact.telUrl}>
                <Phone size={15} aria-hidden="true" /> Call {contact.phone}
              </a>
              <Link className="button button--outline-light" to="/contact">
                Message clinic <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
