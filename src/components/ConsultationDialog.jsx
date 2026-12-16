import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import api, { apiError } from "../api.js";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";

const DEFAULT_SERVICE = "Hearing assessment & audiometry";

const SERVICES = [
  { id: "Hearing assessment & audiometry", label: "Hearing test" },
  { id: "Speech & language therapy", label: "Speech therapy" },
  { id: "Hearing aid fitting & repair", label: "Fitting & repair" },
  { id: "Tinnitus & ear care", label: "Tinnitus & ear care" },
  { id: "Not sure yet", label: "Not sure yet" },
];

const EMPTY = {
  name: "",
  phone: "",
  email: "",
  service: DEFAULT_SERVICE,
  preferred: "",
  message: "",
  consent: false,
  isMinor: false,
  guardianConsent: false,
};

const TRUST_POINTS = [
  { icon: Clock, text: "Same-working-day callback" },
  { icon: Stethoscope, text: "Audiogram & assessment first" },
  { icon: ShieldCheck, text: "RCI & UPISHA registered care" },
];

/**
 * Premium clinic consultation overlay shared across every booking CTA.
 * Posts to /contact so one inbox receives every booking request.
 */
export default function ConsultationDialog({
  open,
  onClose,
  initialService = "",
  initialNote = "",
}) {
  const { settings } = useSite();
  const contact = resolveClinicContact(settings);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const validService = SERVICES.some((entry) => entry.id === initialService)
      ? initialService
      : DEFAULT_SERVICE;
    setForm({ ...EMPTY, service: validService, message: initialNote || "" });
    setErrors({});
    setError("");
    setSent(false);
    setSending(false);
  }, [open, initialService, initialNote]);

  useEffect(() => {
    if (!open) return undefined;

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector("input, textarea, button")?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function validate() {
    const next = {};
    const trimmedPhone = form.phone.trim();
    if (form.name.trim().length < 2) next.name = "Please enter your name.";
    if (!/^[0-9+\-() ]{6,20}$/.test(trimmedPhone) || trimmedPhone.replace(/\D/g, "").length < 6) {
      next.phone = "Enter a valid phone number we can call.";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!form.consent) {
      next.consent = "Please accept the Privacy Notice before submitting.";
    }
    if (form.isMinor && !form.guardianConsent) {
      next.guardianConsent = "Parent or legal guardian consent is required for under-18 bookings.";
    }
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const lines = [`Service: ${form.service}`];
    if (form.preferred.trim()) lines.push(`Preferred day or time: ${form.preferred.trim()}`);
    if (form.message.trim()) lines.push(form.message.trim());

    setSending(true);
    try {
      await api.post("/contact", {
        source: "consultation",
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: lines.join("\n"),
        consent: form.consent,
        consent_version: "2026-12",
        is_minor: form.isMinor,
        guardian_consent: form.isMinor ? form.guardianConsent : false,
      });
      setSent(true);
    } catch (requestError) {
      setError(
        apiError(
          requestError,
          `We could not send your request right now. Please call us on ${contact.phone}.`
        )
      );
    } finally {
      setSending(false);
    }
  }

  return createPortal(
    <div
      className="consult"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="consult__panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="consult-title"
      >
        <aside className="consult__aside">
          <div className="consult__aside-top">
            <span className="consult__pill">Greater Noida West</span>
            <h2 id="consult-title">Book your clinic consultation.</h2>
            <p>
              Every visit begins with listening and testing before any device or therapy plan is
              recommended.
            </p>
          </div>

          <ul className="consult__trust">
            {TRUST_POINTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text}>
                  <span className="consult__trust-icon" aria-hidden="true">
                    <Icon size={15} strokeWidth={1.85} />
                  </span>
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>

          <div className="consult__clinic">
            <a className="consult__call" href={contact.telUrl}>
              <Phone size={15} aria-hidden="true" />
              <span>
                <small>Prefer to call now?</small>
                <strong>{contact.phone}</strong>
              </span>
            </a>
            <p className="consult__address">
              <MapPin size={13} aria-hidden="true" />
              <span>MB Plaza, Bisrakh, Near ACE Divino</span>
            </p>
          </div>
        </aside>

        <div className="consult__main">
          <button
            className="consult__close"
            type="button"
            onClick={onClose}
            aria-label="Close the booking form"
          >
            <X size={18} aria-hidden="true" />
          </button>

          {sent ? (
            <div className="consult__done">
              <span className="consult__done-icon" aria-hidden="true">
                <CheckCircle2 size={24} strokeWidth={1.8} />
              </span>
              <h3>Request received by the clinic.</h3>
              <p>
                Thank you, <strong>{form.name.trim()}</strong>. Our clinic team will call{" "}
                <strong>{form.phone.trim()}</strong> the same working day to confirm your slot.
              </p>

              <dl className="consult__recap">
                <div>
                  <dt>Visit type</dt>
                  <dd>{form.service}</dd>
                </div>
                {form.preferred.trim() && (
                  <div>
                    <dt>Preferred slot</dt>
                    <dd>{form.preferred.trim()}</dd>
                  </div>
                )}
              </dl>

              <div className="consult__done-actions">
                <a className="button" href={contact.telUrl}>
                  <Phone size={15} aria-hidden="true" /> Call {contact.phone}
                </a>
                <button className="button button--ghost" type="button" onClick={onClose}>
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form className="consult__form" onSubmit={handleSubmit} noValidate>
              <div className="consult__form-head">
                <h3>Tell us what you need</h3>
                <p>No online payment or obligation — we call back to confirm your time.</p>
              </div>

              <div className="consult__services" role="group" aria-label="Select a clinic service">
                {SERVICES.map((item) => {
                  const active = form.service === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`consult__chip${active ? " is-active" : ""}`}
                      aria-pressed={active}
                      onClick={() => update("service", item.id)}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="field-grid">
                <label className="field">
                  <span>Full name *</span>
                  <input
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    placeholder="Your name"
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
                    inputMode="tel"
                  />
                  {errors.phone && <em className="field__error">{errors.phone}</em>}
                </label>
              </div>

              <div className="field-grid">
                <label className="field">
                  <span>Preferred day / time</span>
                  <input
                    value={form.preferred}
                    onChange={(event) => update("preferred", event.target.value)}
                    placeholder="e.g. Tomorrow morning"
                  />
                </label>

                <label className="field">
                  <span>Email (optional)</span>
                  <input
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                  {errors.email && <em className="field__error">{errors.email}</em>}
                </label>
              </div>

              <label className="field">
                <span>How can we help?</span>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(event) => update("message", event.target.value)}
                  placeholder="Share preferred appointment notes (keep detailed clinical symptoms for your clinic visit)…"
                />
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
                <span>Booking for a patient under 18 years of age.</span>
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
                      I confirm I am the parent or lawful guardian consenting to book care for this
                      minor under the DPDP Act 2023. *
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
                  I accept the{" "}
                  <Link to="/privacy" onClick={onClose}>
                    Privacy Policy (DPDP Notice)
                  </Link>{" "}
                  and consent to {contact.legalName} contacting me to schedule this appointment. *
                </span>
              </label>
              {errors.consent && <em className="field__error">{errors.consent}</em>}

              {error && (
                <div className="consult__fallback">
                  <p className="notice notice--error">{error}</p>
                  <a className="button button--ghost button--sm" href={contact.telUrl}>
                    <Phone size={15} aria-hidden="true" /> Call {contact.phone}
                  </a>
                </div>
              )}

              <div className="consult__foot">
                <button className="button button--block" type="submit" disabled={sending}>
                  {sending ? "Sending request…" : "Request a consultation"}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
