import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Ear,
  HeartPulse,
  MessageSquare,
  Phone,
  Stethoscope,
} from "lucide-react";
import api, { apiError, mediaUrl } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";
import usePageMeta from "../usePageMeta.js";

const SERVICE_VISUALS = [
  {
    match: /audiometry|assessment|diagnostic/i,
    icon: Ear,
    image: "/media/services/hearing-assessment.webp",
    kicker: "Diagnostic audiology",
    highlight: "Written audiogram & summary included",
    metaLine: "30–60 min clinic visit",
  },
  {
    match: /speech|language|therapy/i,
    icon: MessageSquare,
    image: "/media/services/speech-therapy.webp",
    kicker: "Speech & language",
    highlight: "One-to-one with home practice plans",
    metaLine: "Children & adults",
  },
  {
    match: /fitting|repair|servicing/i,
    icon: Stethoscope,
    image: "/media/services/fitting-repair.webp",
    kicker: "Fitting & servicing",
    highlight: "Unitron & Phonak matched to audiogram",
    metaLine: "Trial & in-house repair",
  },
  {
    match: /tinnitus|wax|ear care/i,
    icon: HeartPulse,
    image: "/media/services/tinnitus-ear-care.webp",
    kicker: "Tinnitus & ear care",
    highlight: "Safe ear care & ringing management",
    metaLine: "Specialist consultation",
  },
];

function resolveServiceVisual(service, index) {
  const title = String(service?.title || "");
  const matched =
    SERVICE_VISUALS.find((entry) => entry.match.test(title)) ||
    SERVICE_VISUALS[index % SERVICE_VISUALS.length];

  return {
    ...matched,
    image: service?.image ? mediaUrl(service.image) : matched.image,
  };
}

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
    "Hearing assessment and audiometry, speech and language therapy, Unitron and Phonak hearing aid fitting and repair, plus tinnitus and ear care at Hear Connect LLP, Greater Noida West."
  );

  const { settings } = useSite();
  const contact = resolveClinicContact(settings);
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

      <section className="section section--paper">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">In-clinic care</span>
              <h2>Diagnostic audiology, speech therapy &amp; fitting.</h2>
            </div>
            <Link className="text-link" to="/contact">
              Book an assessment <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {loading && <p className="notice">Loading services…</p>}
          {error && <p className="notice notice--error">{error}</p>}

          {!loading && !error && services.length === 0 && (
            <p className="notice">
              Our service list is being updated. Please call us on {contact.phone} in the meantime.
            </p>
          )}

          {!loading && !error && services.length > 0 && (
            <div className="service-grid">
              {services.map((service, index) => {
                const visual = resolveServiceVisual(service, index);
                const Icon = visual.icon;
                const stepNum = String(index + 1).padStart(2, "0");

                return (
                  <Link className="service-card" key={service.id} to="/contact">
                    <img
                      className="service-card__bg"
                      src={visual.image}
                      alt=""
                      loading="lazy"
                      width={960}
                      height={960}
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
                        ← {stepNum} · {visual.kicker.toUpperCase()}
                      </span>
                      <div className="service-card__summary">
                        <strong>{visual.highlight}</strong>
                        <p>{service.description}</p>
                      </div>
                      <div className="service-card__foot">
                        <span className="service-card__meta">{visual.metaLine}</span>
                        <span className="service-card__more">
                          Book this service <ArrowRight size={14} aria-hidden="true" />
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

      <section className="section section--ink section--beam-glass">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow--light">What to expect</span>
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
        <div className="wrap services-split">
          <div className="services-split__copy">
            <span className="eyebrow">Care continuity</span>
            <h2>Built around your audiogram — not a sales target.</h2>
            <p>
              Whether you come in for pure-tone audiometry, paediatric speech therapy, or a Unitron
              or Phonak fitting, you leave with clear findings and one clinical team handling every
              review and repair.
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
                <Check size={15} aria-hidden="true" /> Unitron and Phonak ranges fitted and serviced
                in house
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
