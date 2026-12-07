import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Ear,
  HeartPulse,
  MessageSquare,
  Stethoscope,
} from "lucide-react";
import api, { apiError } from "../api";
import usePageMeta from "../usePageMeta.js";

const SERVICE_ICONS = [Ear, MessageSquare, Stethoscope, HeartPulse];

const VISIT_STEPS = [
  {
    title: "Talk to us first",
    text: "Tell us what you have noticed — missed words, ringing, a child not speaking yet. We book the right assessment, not the longest one.",
  },
  {
    title: "The assessment",
    text: "30 to 60 minutes in a sound-treated room, including otoscopy and pure-tone audiometry. Speech evaluations are play-based for children.",
  },
  {
    title: "Results explained",
    text: "You see the audiogram or report on the screen and leave with a printed copy and a plain-language summary.",
  },
  {
    title: "A plan and a review",
    text: "Therapy schedule, hearing aid trial or a simple watch-and-review date — plus a follow-up call from your specialist.",
  },
];

export default function Services() {
  usePageMeta(
    "Services",
    "Hearing assessment and audiometry, speech and language therapy, hearing aid fitting and repair, plus tinnitus and ear care at Hear Connect, Ahmedabad."
  );

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .get("/services")
      .then(({ data }) => {
        if (!cancelled) setServices(data || []);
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
            your family, school or doctor. No packages, no upselling.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          {loading && <p className="notice">Loading services…</p>}
          {error && <p className="notice notice--error">{error}</p>}

          {!loading && !error && services.length === 0 && (
            <p className="notice">Our service list is being updated. Please call the clinic in the meantime.</p>
          )}

          <div className="service-grid">
            {services.map((service, index) => {
              const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
              return (
                <article className="service-card" key={service.id}>
                  <div className="service-card__top">
                    <span className="service-card__icon" aria-hidden="true">
                      <Icon size={22} strokeWidth={1.6} />
                    </span>
                    <span className="service-card__index">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h2>{service.title}</h2>
                  <p>{service.description}</p>
                  <div className="service-card__meta">
                    <span>Clinic visit</span>
                    <span>Written plan included</span>
                  </div>
                  <Link className="service-card__link" to="/contact">
                    Book this service <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="services-note">
            <div>
              <span className="eyebrow">Not sure what to book?</span>
              <h2>Tell us the symptom. We will pick the appointment.</h2>
              <p>Call the clinic and describe what you are noticing — our front desk will guide you.</p>
            </div>
            <div className="services-note__actions">
              <Link className="button" to="/contact">
                Contact the clinic
              </Link>
              <Link className="button button--ghost" to="/products">
                Shop the range
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">What to expect</span>
              <h2>How a visit at Hear Connect works.</h2>
            </div>
            <Link className="text-link" to="/contact">
              Book a first visit <ArrowRight size={15} aria-hidden="true" />
            </Link>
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
        <div className="wrap">
          <div className="cta-band">
            <div>
              <span className="eyebrow eyebrow--light">Ready when you are</span>
              <h2>Book the appointment that fits what you are noticing.</h2>
              <p>Call, WhatsApp or send a message and we will guide you to the right specialist.</p>
            </div>
            <div className="cta-band__actions">
              <Link className="button button--light" to="/contact">
                Book an appointment
              </Link>
              <Link className="button button--outline-light" to="/faq">
                Read common questions
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
