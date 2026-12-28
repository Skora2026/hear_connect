import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Clock, Phone } from "lucide-react";
import api, { apiError, mediaUrl, toArray } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";
import { resolveServiceVisual } from "../clinicContent.js";
import usePageMeta from "../usePageMeta.js";

function Paragraphs({ text }) {
  const blocks = String(text || "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks.map((block, index) => <p key={index}>{block}</p>);
}

export default function ServiceDetail() {
  const { slug } = useParams();
  const { settings, openConsultation } = useSite();
  const contact = resolveClinicContact(settings);

  const [service, setService] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  usePageMeta(
    service?.title || "Service",
    service?.summary || service?.description || "Clinic service at Hear Connect Speech & Hearing Clinic.",
    service?.image || null
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/services/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (!cancelled) setService(data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this service."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    api
      .get("/services")
      .then(({ data }) => {
        if (!cancelled) setRelated(toArray(data));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <p className="notice">Loading service…</p>
        </div>
      </section>
    );
  }

  if (error || !service) {
    return (
      <section className="section">
        <div className="wrap">
          <div className="content-empty">
            <h1>Service not found</h1>
            <p>{error || "This service may have been renamed or removed."}</p>
            <Link className="button button--ghost" to="/services">
              <ArrowLeft size={16} aria-hidden="true" /> All services
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const visual = resolveServiceVisual(service, 0);
  const image = service.image ? mediaUrl(service.image) : visual.image;
  const highlights = String(service.highlights || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const siblings = related
    .filter((item) => item.slug !== service.slug && item.category === service.category)
    .slice(0, 3);

  return (
    <>
      <section className="page-hero detail-hero">
        <div className="wrap">
          <div className="page-hero__inner">
            <div className="breadcrumbs">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/services">Services</Link>
              <span aria-hidden="true">/</span>
              <span>{service.title}</span>
            </div>
            <span className="eyebrow">{service.category || visual.kicker}</span>
            <h1>{service.title}</h1>
            <p>{service.summary || service.description}</p>
            <div className="detail-hero__meta">
              {service.price_note && (
                <span>
                  <Clock size={15} aria-hidden="true" /> {service.price_note}
                </span>
              )}
              <span>
                <Phone size={15} aria-hidden="true" /> {contact.phone}
              </span>
            </div>
          </div>
          <div className="detail-hero__media">
            <img
              src={image}
              alt={service.image_alt || service.title}
              width={960}
              height={720}
            />
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap detail-layout">
          <div>
            <Link className="content-back" to="/services">
              <ArrowLeft size={15} aria-hidden="true" /> All services
            </Link>
            <div className="article-content">
              <Paragraphs text={service.description} />
            </div>

            {highlights.length > 0 && (
              <ul className="highlight-list">
                {highlights.map((line) => (
                  <li key={line}>
                    <Check size={16} aria-hidden="true" /> {line}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside className="detail-aside">
            <span className="eyebrow">Book this service</span>
            <h2>Speak to the clinic before you visit.</h2>
            <p>
              Tell us what you have noticed and the team will confirm the right appointment, duration
              and exact fee in Indian Rupees (INR) before your visit.
            </p>
            <div className="detail-aside__actions">
              <a className="button" href={contact.telUrl}>
                <Phone size={15} aria-hidden="true" /> Call {contact.phone}
              </a>
              <button
                className="button button--ghost"
                type="button"
                onClick={() =>
                  openConsultation({
                    service:
                      service.category === "Speech Therapy"
                        ? "Speech & language therapy"
                        : "Hearing assessment & audiometry",
                    note: `Service: ${service.title}`,
                  })
                }
              >
                Request a callback <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
            <dl className="detail-facts">
              <div>
                <dt>Clinic</dt>
                <dd>{contact.clinicName}</dd>
              </div>
              <div>
                <dt>Currency</dt>
                <dd>Billed in INR (₹) · GST invoice issued</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>Bisrakh, Greater Noida West</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{contact.email}</dd>
              </div>
            </dl>
            <p className="admin-muted">
              Reports and home plans are shared in writing after every visit. Covered by our{" "}
              <Link to="/refund-policy">Cancellation &amp; Refund Policy</Link>.
            </p>
          </aside>
        </div>
      </section>

      {siblings.length > 0 && (
        <section className="section section--tight">
          <div className="wrap">
            <div className="section-head">
              <div>
                <span className="eyebrow">Related care</span>
                <h2>Other {service.category || "clinic"} services.</h2>
              </div>
              <Link className="text-link" to="/services">
                All services <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="content-grid">
              {siblings.map((item) => {
                const itemVisual = resolveServiceVisual(item, 0);
                return (
                  <Link className="content-card" key={item.id} to={`/services/${item.slug}`}>
                    <div className="content-card__media">
                      <img
                        src={item.image ? mediaUrl(item.image) : itemVisual.image}
                        alt={item.image_alt || item.title}
                        loading="lazy"
                        width={960}
                        height={600}
                      />
                    </div>
                    <div className="content-card__body">
                      <span className="content-card__kicker">{item.category}</span>
                      <h3 className="content-card__title">{item.title}</h3>
                      <p className="content-card__text">{item.summary}</p>
                      <div className="content-card__foot">
                        <span>{item.price_note || itemVisual.metaLine}</span>
                        <span className="content-card__more">
                          View service <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
