import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import api, { apiError } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { directionsHref, mapEmbedSrc, telHref, whatsappHref } from "../format.js";
import usePageMeta from "../usePageMeta.js";

const EMPTY = { name: "", phone: "", email: "", message: "" };

export default function Contact() {
  const { settings, error: settingsError } = useSite();

  usePageMeta(
    "Contact & directions",
    "Call, WhatsApp or message Hear Connect in Ahmedabad to book a hearing test, a speech therapy session or a hearing aid fitting."
  );

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Please tell us your name.";
    if (!/^[0-9+\-() ]{6,20}$/.test(form.phone.trim())) next.phone = "Enter a phone number we can call back on.";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "That email address does not look right.";
    }
    if (form.message.trim().length < 10) next.message = "A sentence or two helps us route your message.";
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitted(false);

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSending(true);
    try {
      await api.post("/contact", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm(EMPTY);
    } catch (requestError) {
      setError(
        apiError(
          requestError,
          "We could not send your message right now. Please call or WhatsApp the clinic."
        )
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Contact</span>
          </div>
          <span className="eyebrow">Contact</span>
          <h1>Tell us what you are noticing.</h1>
          <p>
            Call, message on WhatsApp, or send a note below. We reply the same working day and can
            usually offer an appointment within the week.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap contact-grid">
          <form className="contact-form" onSubmit={handleSubmit} noValidate>
            <div className="contact-form__head">
              <span className="contact-form__icon" aria-hidden="true">
                <Send size={19} strokeWidth={1.7} />
              </span>
              <div>
                <h2>Send a message</h2>
                <p>Fields marked with * are required. We never share your details.</p>
              </div>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Name *</span>
                <input
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                />
                {errors.name && <em className="field__error">{errors.name}</em>}
              </label>

              <label className="field">
                <span>Phone *</span>
                <input
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                />
                {errors.phone && <em className="field__error">{errors.phone}</em>}
              </label>
            </div>

            <label className="field">
              <span>Email</span>
              <input
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {errors.email && <em className="field__error">{errors.email}</em>}
            </label>

            <label className="field">
              <span>How can we help? *</span>
              <textarea
                rows="5"
                value={form.message}
                onChange={(event) => update("message", event.target.value)}
                placeholder="For example: my father has stopped following conversations and we would like a hearing test."
              />
              {errors.message && <em className="field__error">{errors.message}</em>}
            </label>

            <button className="button" type="submit" disabled={sending}>
              {sending ? "Sending…" : "Send message"} <ArrowRight size={16} aria-hidden="true" />
            </button>

            {submitted && (
              <div className="notice notice--success">
                <strong>Thanks — your message is with the clinic.</strong> We reply the same working
                day. If it is urgent, please call or WhatsApp us and we will help straight away.
              </div>
            )}

            {error && <p className="notice notice--error">{error}</p>}
            {settingsError && <p className="notice notice--error">{settingsError}</p>}
          </form>

          <aside className="contact-side">
            <div className="contact-card">
              <span className="eyebrow eyebrow--light">Clinic details</span>
              <h2>Hear Connect Speech &amp; Hearing Clinic</h2>
              <ul className="contact-list">
                {settings.phone && (
                  <li>
                    <Phone size={17} aria-hidden="true" />
                    <span>
                      <span>Phone</span>
                      <a href={telHref(settings.phone)}>{settings.phone}</a>
                    </span>
                  </li>
                )}
                {settings.email && (
                  <li>
                    <Mail size={17} aria-hidden="true" />
                    <span>
                      <span>Email</span>
                      <a href={`mailto:${settings.email}`}>{settings.email}</a>
                    </span>
                  </li>
                )}
                {settings.address && (
                  <li>
                    <MapPin size={17} aria-hidden="true" />
                    <span>
                      <span>Address</span>
                      <p>{settings.address}</p>
                    </span>
                  </li>
                )}
                {settings.hours && (
                  <li>
                    <Clock size={17} aria-hidden="true" />
                    <span>
                      <span>Hours</span>
                      <p>{settings.hours}</p>
                    </span>
                  </li>
                )}
              </ul>

              <div className="contact-card__actions">
                {settings.whatsapp && (
                  <a
                    className="button button--accent"
                    href={whatsappHref(settings.whatsapp, "Hello Hear Connect, I would like to book an appointment.")}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={16} aria-hidden="true" /> WhatsApp us
                  </a>
                )}
                <a
                  className="button button--outline-light"
                  href={directionsHref(settings.map_link, settings.address)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Get directions
                </a>
              </div>

              {(settings.instagram || settings.facebook) && (
                <div className="contact-socials">
                  {settings.instagram && (
                    <a href={settings.instagram} target="_blank" rel="noreferrer">
                      Instagram
                    </a>
                  )}
                  {settings.facebook && (
                    <a href={settings.facebook} target="_blank" rel="noreferrer">
                      Facebook
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="contact-note">
              <span className="contact-note__icon" aria-hidden="true">
                <CalendarCheck size={18} strokeWidth={1.7} />
              </span>
              <div>
                <strong>Visiting for the first time?</strong>
                <p>
                  Bring any previous hearing reports, a list of medicines you take and — for children —
                  a favourite small toy. Plan for about an hour.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="section section--flush">
        <div className="wrap">
          <div className="map-card">
            <iframe
              title="Hear Connect clinic location"
              src={mapEmbedSrc(settings.map_link, settings.address)}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <div className="map-card__bar">
              <span>{settings.address || "Hear Connect Speech & Hearing Clinic"}</span>
              <a
                className="text-link"
                href={directionsHref(settings.map_link, settings.address)}
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps <ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
