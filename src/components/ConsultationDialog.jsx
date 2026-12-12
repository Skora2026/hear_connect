import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, CheckCircle2, Phone, X } from "lucide-react";
import api, { apiError } from "../api.js";
import { useSite } from "../context/SiteContext.jsx";
import { resolveClinicContact } from "../format.js";

const EMPTY = {
  name: "",
  phone: "",
  email: "",
  service: "Hearing assessment & audiometry",
  preferred: "",
  message: "",
};

// The four services the clinic lists, plus an open option.
const SERVICES = [
  "Hearing assessment & audiometry",
  "Speech & language therapy",
  "Hearing aid fitting & repair",
  "Tinnitus & ear care",
  "Not sure yet",
];

/**
 * Booking overlay opened from the header. It posts to the same contact endpoint
 * as the Contact page, so one inbox receives every request.
 */
export default function ConsultationDialog({ open, onClose }) {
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

  // Start each visit with a clean form.
  useEffect(() => {
    if (!open) return;
    setForm(EMPTY);
    setErrors({});
    setError("");
    setSent(false);
    setSending(false);
  }, [open]);

  // Lock the page, move focus into the panel, and keep Tab inside it.
  useEffect(() => {
    if (!open) return undefined;

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector("input, select, textarea")?.focus();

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
    if (form.name.trim().length < 2) next.name = "Please tell us your name.";
    if (!/^[0-9+\-() ]{6,20}$/.test(form.phone.trim())) {
      next.phone = "Enter a phone number we can call back on.";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = "That email address does not look right.";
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
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: lines.join("\n"),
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
        <div className="consult__head">
          <div>
            <span className="eyebrow">Book a consultation</span>
            <h2 id="consult-title">Tell us what you are noticing.</h2>
            <p>
              Send a short request and the clinic will call you back to fix a time. No payment is
              taken here.
            </p>
          </div>
          <button
            className="consult__close"
            type="button"
            onClick={onClose}
            aria-label="Close the booking form"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {sent ? (
          <div className="consult__done">
            <span className="consult__done-icon" aria-hidden="true">
              <CheckCircle2 size={22} />
            </span>
            <h3>Thank you. Your request is with the clinic.</h3>
            <p>
              We reply the same working day. If it is urgent, call {contact.phone} and we will help
              straight away.
            </p>
            <div className="consult__done-actions">
              <a className="button" href={contact.telUrl}>
                <Phone size={15} aria-hidden="true" /> Call the clinic
              </a>
              <button className="button button--ghost" type="button" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form className="consult__form" onSubmit={handleSubmit} noValidate>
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

            <div className="field-grid">
              <label className="field">
                <span>What do you need?</span>
                <select
                  value={form.service}
                  onChange={(event) => update("service", event.target.value)}
                >
                  {SERVICES.map((service) => (
                    <option key={service} value={service}>
                      {service}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Preferred day or time</span>
                <input
                  value={form.preferred}
                  onChange={(event) => update("preferred", event.target.value)}
                  placeholder="For example: Saturday morning"
                />
              </label>
            </div>

            <label className="field">
              <span>Anything else?</span>
              <textarea
                rows={4}
                value={form.message}
                onChange={(event) => update("message", event.target.value)}
                placeholder="For example: my father has stopped following conversations."
              />
            </label>

            {error && (
              <div className="consult__fallback">
                <p className="notice notice--error">{error}</p>
                <a className="button button--ghost" href={contact.telUrl}>
                  <Phone size={15} aria-hidden="true" /> Call {contact.phone}
                </a>
              </div>
            )}

            <div className="consult__foot">
              <button className="button" type="submit" disabled={sending}>
                {sending ? "Sending…" : "Request a consultation"}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <span>We reply the same working day.</span>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
