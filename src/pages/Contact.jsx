import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  ClipboardList,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import api, { apiError } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { CLINIC_NAME, resolveClinicContact, whatsappHref } from "../format.js";
import { FeatureSectionWithCardGradient } from "../components/ui/FeatureSectionWithCardGradient.jsx";
import usePageMeta from "../usePageMeta.js";

const EMPTY = {
  name: "",
  phone: "",
  email: "",
  message: "",
  consent: false,
  isMinor: false,
  guardianConsent: false,
};

const PREP_ITEMS = [
  {
    icon: FileText,
    title: "Previous hearing reports",
    text: "Bring any older audiograms or ENT notes so your specialist can compare changes over time.",
  },
  {
    icon: ClipboardList,
    title: "List of current medicines",
    text: "Helpful context for ear care, tinnitus consultations, and safe diagnostic planning.",
  },
  {
    icon: Clock,
    title: "Plan about an hour",
    text: "Testing, explaining the audiogram in plain language, and trialling options never feels rushed.",
  },
];

export default function Contact() {
  const { settings, error: settingsError } = useSite();
  const contact = resolveClinicContact(settings);

  usePageMeta(
    "Contact & directions",
    "Call, email or message Hear Connect Speech & Hearing Clinic in Greater Noida West to book a hearing test, a speech therapy session or a hearing aid fitting."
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
    if (!/^[0-9+\-() ]{6,20}$/.test(form.phone.trim())) {
      next.phone = "Enter a phone number we can call back on.";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "That email address does not look right.";
    }
    if (form.message.trim().length < 10) {
      next.message = "A sentence or two helps us route your message.";
    }
    if (!form.consent) {
      next.consent = "Please accept the Privacy Notice before sending your enquiry.";
    }
    if (form.isMinor && !form.guardianConsent) {
      next.guardianConsent = "Parent or legal guardian consent is required for patients under 18.";
    }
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
        source: "contact",
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
        consent: form.consent,
        consent_version: "2026-12",
        is_minor: form.isMinor,
        guardian_consent: form.isMinor ? form.guardianConsent : false,
      });
      setSubmitted(true);
      setForm(EMPTY);
    } catch (requestError) {
      setError(
        apiError(
          requestError,
          `We could not send your message right now. Please call us on ${contact.phone}.`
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
            Call the clinic directly, write by email, or send a note below. We reply the same
            working day and can usually offer an appointment within the week.
          </p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          <FeatureSectionWithCardGradient
            className="feature-grid--flush"
            columns={3}
            items={[
              {
                key: "call",
                eyebrow: (
                  <>
                    <Phone size={13} strokeWidth={1.7} aria-hidden="true" /> Call clinic
                  </>
                ),
                title: contact.phone,
                description: "Speak with our front desk to pick the right appointment.",
                action: (
                  <>
                    Call now <ArrowRight size={13} aria-hidden="true" />
                  </>
                ),
                emphasis: true,
                href: contact.telUrl,
              },
              {
                key: "email",
                eyebrow: (
                  <>
                    <Mail size={13} strokeWidth={1.7} aria-hidden="true" /> Email
                  </>
                ),
                title: contact.email,
                description: "Share previous audiograms or device questions in writing.",
                action: (
                  <>
                    Send email <ArrowRight size={13} aria-hidden="true" />
                  </>
                ),
                emphasis: true,
                href: `mailto:${contact.email}`,
              },
              {
                key: "visit",
                eyebrow: (
                  <>
                    <MapPin size={13} strokeWidth={1.7} aria-hidden="true" /> Visit clinic
                  </>
                ),
                title: "Shop No. 26, MB Plaza",
                description: "Bisrakh, Near ACE Divino, Greater Noida West, Sector-1, Gautam Buddh Nagar (U.P.).",
                action: (
                  <>
                    Open Maps <ArrowRight size={13} aria-hidden="true" />
                  </>
                ),
                emphasis: true,
                href: contact.directionsUrl,
                external: true,
              },
            ]}
          />

          <div className="contact-grid">
            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              <div className="contact-form__head">
                <span className="contact-form__icon" aria-hidden="true">
                  <Send size={19} strokeWidth={1.7} />
                </span>
                <div>
                  <span className="eyebrow">Online enquiry</span>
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
                    placeholder="+91 92890 40953"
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

              <label className="checkout-consent checkout-consent--subtle">
                <input
                  type="checkbox"
                  checked={form.isMinor}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isMinor: event.target.checked,
                      guardianConsent: event.target.checked ? current.guardianConsent : false,
                    }))
                  }
                />
                <span>This enquiry is for a patient under 18 years of age.</span>
              </label>

              {form.isMinor && (
                <>
                  <label
                    className={
                      errors.guardianConsent ? "checkout-consent has-error" : "checkout-consent"
                    }
                  >
                    <input
                      type="checkbox"
                      checked={form.guardianConsent}
                      onChange={(event) => {
                        update("guardianConsent", event.target.checked);
                        setErrors((current) => ({ ...current, guardianConsent: "" }));
                      }}
                    />
                    <span>
                      I confirm I am the parent or lawful guardian consenting to submit this minor&rsquo;s
                      details under the DPDP Act 2023. *
                    </span>
                  </label>
                  {errors.guardianConsent && (
                    <em className="field__error">{errors.guardianConsent}</em>
                  )}
                </>
              )}

              <label className={errors.consent ? "checkout-consent has-error" : "checkout-consent"}>
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(event) => {
                    update("consent", event.target.checked);
                    setErrors((current) => ({ ...current, consent: "" }));
                  }}
                />
                <span>
                  I have read the{" "}
                  <Link to="/privacy">Privacy Policy (DPDP Notice)</Link> and consent to{" "}
                  {contact.legalName} using my contact details to respond to this enquiry. You may
                  withdraw consent anytime. *
                </span>
              </label>
              {errors.consent && <em className="field__error">{errors.consent}</em>}

              <div className="contact-form__foot">
                <button className="button" type="submit" disabled={sending}>
                  {sending ? "Sending…" : "Send message"} <ArrowRight size={16} aria-hidden="true" />
                </button>
                <span>Replies the same working day</span>
              </div>

              {submitted && (
                <div className="notice notice--success">
                  <strong>Thanks — your message is with the clinic.</strong> We reply the same working
                  day. If it is urgent, please call us on {contact.phone} and we will help straight
                  away.
                </div>
              )}

              {error && <p className="notice notice--error">{error}</p>}
              {settingsError && <p className="notice notice--error">{settingsError}</p>}
            </form>

            <aside className="contact-side">
              <div className="contact-card">
                <span className="eyebrow eyebrow--light">Clinic details</span>
                <h2>{CLINIC_NAME}</h2>
                <ul className="contact-list">
                  <li>
                    <Phone size={17} aria-hidden="true" />
                    <span>
                      <span>Phone</span>
                      <a href={contact.telUrl}>{contact.phone}</a>
                    </span>
                  </li>
                  <li>
                    <Mail size={17} aria-hidden="true" />
                    <span>
                      <span>Email</span>
                      <a href={`mailto:${contact.email}`}>{contact.email}</a>
                    </span>
                  </li>
                  <li>
                    <MapPin size={17} aria-hidden="true" />
                    <span>
                      <span>Clinic address</span>
                      <p>{contact.address}</p>
                    </span>
                  </li>
                  <li>
                    <MapPin size={17} aria-hidden="true" />
                    <span>
                      <span>Registered office ({contact.legalName})</span>
                      <p>{contact.registeredAddress}</p>
                    </span>
                  </li>
                  <li>
                    <Clock size={17} aria-hidden="true" />
                    <span>
                      <span>Hours &amp; support SLA</span>
                      <p>{contact.hoursDisplay} · Same-working-day email &amp; phone support</p>
                    </span>
                  </li>
                </ul>

                <div className="contact-card__actions">
                  <a className="button button--light" href={contact.telUrl}>
                    <Phone size={15} aria-hidden="true" /> Call clinic
                  </a>
                  {contact.whatsapp && (
                    <a
                      className="button button--accent"
                      href={whatsappHref(
                        contact.whatsapp,
                        "Hello Hear Connect, I would like to book an appointment."
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={16} aria-hidden="true" /> WhatsApp us
                    </a>
                  )}
                  <a
                    className="button button--outline-light"
                    href={contact.directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Get directions <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </div>

                <div className="brand-band__tags contact-card__tags">
                  <span>LLPIN {contact.llpin}</span>
                  <span>GSTIN {contact.gstin}</span>
                  <span>{contact.udyamNo}</span>
                  <span>RCI {contact.rciRegNo}</span>
                </div>
                <p className="contact-grievance">
                  Grievance Officer: {contact.contactName} ({contact.email} · {contact.phone})
                </p>

                {(contact.instagram || contact.facebook) && (
                  <div className="contact-socials">
                    {contact.instagram && (
                      <a href={contact.instagram} target="_blank" rel="noreferrer">
                        Instagram
                      </a>
                    )}
                    {contact.facebook && (
                      <a href={contact.facebook} target="_blank" rel="noreferrer">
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
                    Bring any previous hearing reports, a list of medicines you take and — for
                    children — a favourite small toy. Plan for about an hour.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section section--ink section--beam-glass">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow eyebrow--light">Find us</span>
              <h2>Greater Noida West clinic location.</h2>
            </div>
            <a
              className="text-link"
              href={contact.directionsUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Maps <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>

          <div className="map-card">
            <iframe
              title="Hear Connect clinic location"
              src={contact.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <div className="map-card__bar">
              <span>{contact.address}</span>
              <a
                className="text-link"
                href={contact.directionsUrl}
                target="_blank"
                rel="noreferrer"
              >
                Get directions <ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <div className="section-head">
            <div>
              <span className="eyebrow">Before your visit</span>
              <h2>Three things that help on day one.</h2>
            </div>
            <Link className="text-link" to="/services">
              Explore clinic services <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="prep-grid">
            {PREP_ITEMS.map((item, index) => {
              const Icon = item.icon;
              return (
                <article className="value-row" key={item.title}>
                  <span className="value-row__badge">
                    <Icon size={17} aria-hidden="true" />
                    <small>{String(index + 1).padStart(2, "0")}</small>
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
