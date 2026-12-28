import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ImagePlus,
  Lock,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import api, { apiError, mediaUrl } from "../api";
import { useCart } from "../context/CartContext.jsx";
import { useSite } from "../context/SiteContext.jsx";
import ProductVisual from "../components/ProductVisual.jsx";
import { formatPrice, telHref, whatsappHref } from "../format.js";
import usePageMeta from "../usePageMeta.js";

const EMPTY_FORM = { name: "", phone: "", email: "", address: "", txn: "" };
const PHONE_PATTERN = /^[0-9+\-() ]{6,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_IMAGE = /^image\/(jpeg|png|webp|gif)$/;
const MAX_BYTES = 5 * 1024 * 1024;

export default function Checkout() {
  const { settings } = useSite();
  const { lines, subtotal, count, loading, clear, refreshProducts } = useCart();

  usePageMeta(
    "Checkout",
    "Guest checkout at Hear Connect: pay by UPI QR code and upload your payment screenshot. The clinic confirms every order after verifying the payment.",
    null,
    { noindex: true }
  );

  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [proof, setProof] = useState(null);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const previewUrl = useMemo(() => (proof ? URL.createObjectURL(proof) : ""), [proof]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleProof(event) {
    const file = event.target.files?.[0] || null;
    setErrors((current) => ({ ...current, proof: "" }));

    if (!file) {
      setProof(null);
      return;
    }
    if (!ALLOWED_IMAGE.test(file.type)) {
      setProof(null);
      event.target.value = "";
      setErrors((current) => ({
        ...current,
        proof: "The screenshot must be a JPG, PNG, WebP or GIF image.",
      }));
      return;
    }
    if (file.size > MAX_BYTES) {
      setProof(null);
      event.target.value = "";
      setErrors((current) => ({
        ...current,
        proof: "The screenshot must be 5 MB or smaller.",
      }));
      return;
    }
    setProof(file);
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Please enter your full name.";
    const trimmedPhone = form.phone.trim();
    if (!PHONE_PATTERN.test(trimmedPhone) || trimmedPhone.replace(/\D/g, "").length < 6) {
      next.phone = "Enter a phone number we can call you on.";
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) next.email = "Enter a valid email address for your receipt.";
    if (form.address.trim().length < 10) next.address = "Please enter your full delivery address.";
    if (!proof) next.proof = "Please upload a screenshot of your UPI payment.";
    if (!acceptedPolicies) {
      next.acceptedPolicies = "Please accept the Terms, Privacy Policy and Cancellation & Refund Policy.";
    }
    return next;
  }

  async function copyUpi() {
    try {
      await navigator.clipboard.writeText(settings.upi_id || "");
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    const payload = new FormData();
    payload.append("customer_name", form.name.trim());
    payload.append("phone", form.phone.trim());
    payload.append("email", form.email.trim());
    payload.append("address", form.address.trim());
    payload.append("payment_method", "qr");
    if (form.txn.trim()) payload.append("txn_id", form.txn.trim());
    payload.append("items", JSON.stringify(lines.map((line) => ({ id: line.id, qty: line.qty }))));
    payload.append("payment_proof", proof);
    payload.append("consent", String(acceptedPolicies));
    payload.append("consent_version", "2026-12");

    try {
      const { data } = await api.post("/orders", payload);
      try {
        sessionStorage.setItem(
          "hc_last_order",
          JSON.stringify({ ...data, email: form.email.trim(), customer_name: form.name.trim() })
        );
      } catch {
        // Storage can be blocked; the confirmation page then falls back to the phone lookup.
      }
      clear();
      refreshProducts();
      navigate(`/order/${data.order_no}`, { replace: true });
    } catch (requestError) {
      setError(apiError(requestError, "Could not place the order. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <p className="notice">Loading checkout…</p>
        </div>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="section">
        <div className="wrap empty-state">
          <span className="eyebrow">Checkout</span>
          <h1>There is nothing to check out yet.</h1>
          <p>Add a product to your cart and come back here to pay by UPI.</p>
          <Link className="button" to="/products">
            Visit the shop
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-hero page-hero--shop">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/cart">Cart</Link>
            <span aria-hidden="true">/</span>
            <span>Checkout</span>
          </div>
          <span className="eyebrow">Secure checkout</span>
          <h1>Pay by UPI, then upload the screenshot.</h1>
          <p>
            Guest checkout — no account needed. Pay the exact amount to our UPI ID, upload the payment
            screenshot below and place your order. We will confirm it after verifying the payment.
          </p>
          <ol className="checkout-steps" aria-label="Checkout progress">
            <li className="is-done">
              <span>1</span> Cart
            </li>
            <li className="is-current">
              <span>2</span> Details &amp; payment
            </li>
            <li>
              <span>3</span> Confirmation
            </li>
          </ol>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap checkout-grid">
          <form className="checkout-form" onSubmit={handleSubmit} noValidate>
            <div className="form-section">
              <div className="form-section__head">
                <h2>Contact details</h2>
                <span>Step 1 of 2</span>
              </div>
              <div className="field-grid">
                <label className="field">
                  <span>Full name *</span>
                  <input
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    autoComplete="name"
                    placeholder="Your full name"
                  />
                  {errors.name && <em className="field__error">{errors.name}</em>}
                </label>

                <label className="field">
                  <span>Phone *</span>
                  <input
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                  />
                  {errors.phone && <em className="field__error">{errors.phone}</em>}
                </label>
              </div>

              <label className="field">
                <span>Email *</span>
                <input
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
                {errors.email && <em className="field__error">{errors.email}</em>}
              </label>
            </div>

            <div className="form-section">
              <div className="form-section__head">
                <h2>Delivery</h2>
                <span>Clinic pickup or local delivery</span>
              </div>
              <label className="field">
                <span>Delivery address *</span>
                <textarea
                  rows="3"
                  value={form.address}
                  onChange={(event) => update("address", event.target.value)}
                  autoComplete="street-address"
                  placeholder="House, street, area, city, PIN code"
                />
                {errors.address && <em className="field__error">{errors.address}</em>}
              </label>
            </div>

            <div className="form-section">
              <div className="form-section__head">
                <h2>Payment</h2>
                <span>Step 2 of 2</span>
              </div>

              <div className="pay-box">
                <div className="pay-box__qr">
                  {settings.payment_qr_image && !qrFailed ? (
                    <img
                      src={mediaUrl(settings.payment_qr_image)}
                      alt="UPI QR code for Hear Connect"
                      onError={() => setQrFailed(true)}
                    />
                  ) : (
                    <span className="pay-box__qr-empty">
                      Pay in INR via clinic-confirmed UPI transfer
                      {settings.phone ? ` (call ${settings.phone})` : ""} and attach your receipt below.
                    </span>
                  )}
                  <span className="pay-box__secure">
                    <Lock size={13} aria-hidden="true" /> Scan with any UPI app
                  </span>
                </div>

                <div className="pay-box__details">
                  <span className="pay-box__label">Amount to pay</span>
                  <strong className="pay-box__amount">{formatPrice(subtotal)}</strong>

                  <span className="pay-box__label">UPI ID</span>
                  <div className="pay-box__upi">
                    <code>{settings.upi_id || "Ask the clinic for the UPI ID"}</code>
                    {settings.upi_id && (
                      <button className="link-button" type="button" onClick={copyUpi}>
                        {copied ? (
                          <>
                            <Check size={14} /> Copied
                          </>
                        ) : (
                          <>
                            <Copy size={14} /> Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <ol className="pay-box__steps">
                    <li>Scan the QR or pay to the UPI ID above.</li>
                    <li>Save the payment confirmation screenshot.</li>
                    <li>Upload it below and place your order.</li>
                  </ol>
                </div>
              </div>

              <label className="field">
                <span>UPI transaction ID (optional)</span>
                <input
                  value={form.txn}
                  onChange={(event) => update("txn", event.target.value)}
                  placeholder="e.g. 431298765432"
                />
              </label>

              <label className={errors.proof ? "field field--file has-error" : "field field--file"}>
                <span>Payment screenshot *</span>
                <span className="file-drop">
                  <ImagePlus size={20} aria-hidden="true" />
                  <span>
                    <strong>{proof ? proof.name : "Upload your payment screenshot"}</strong>
                    <em>JPG, PNG, WebP or GIF · up to 5 MB</em>
                  </span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleProof} />
                </span>
                {errors.proof && <em className="field__error">{errors.proof}</em>}
                {previewUrl && (
                  <span className="checkout-proof">
                    <img src={previewUrl} alt="Selected payment screenshot preview" />
                    <span className="checkout-proof__name">{proof.name}</span>
                  </span>
                )}
              </label>
            </div>

            {error && <p className="notice notice--error">{error}</p>}

            <label className={errors.acceptedPolicies ? "checkout-consent has-error" : "checkout-consent"}>
              <input
                type="checkbox"
                checked={acceptedPolicies}
                onChange={(event) => {
                  setAcceptedPolicies(event.target.checked);
                  setErrors((current) => ({ ...current, acceptedPolicies: "" }));
                }}
              />
              <span>
                I confirm I am 18+ (or an authorised guardian) and accept the{" "}
                <Link to="/terms" target="_blank" rel="noreferrer">
                  Terms of Service
                </Link>
                ,{" "}
                <Link to="/privacy" target="_blank" rel="noreferrer">
                  Privacy Policy (DPDP Notice)
                </Link>{" "}
                and{" "}
                <Link to="/refund-policy" target="_blank" rel="noreferrer">
                  Cancellation &amp; Refund Policy
                </Link>
                . *
              </span>
            </label>
            {errors.acceptedPolicies && <em className="field__error">{errors.acceptedPolicies}</em>}

            <button className="button button--block" type="submit" disabled={submitting}>
              {submitting ? "Placing order…" : `Place order · ${formatPrice(subtotal)}`}
            </button>
            <p className="checkout-form__fineprint">
              All amounts are in Indian Rupees (INR) inclusive of GST. Nothing is dispatched until
              payment verification completes. Orders ship strictly within India.
            </p>
          </form>

          <aside className="summary-card checkout-summary">
            <h2>
              Order summary <span className="checkout-summary__count">({count})</span>
            </h2>

            <ul className="checkout-summary__items">
              {lines.map((line) => (
                <li key={line.id}>
                  <ProductVisual product={line.product} className="checkout-summary__art" />
                  <div>
                    <strong>{line.product.name}</strong>
                    <span>
                      {line.qty} × {formatPrice(line.price)}
                    </span>
                  </div>
                  <span>{formatPrice(line.lineTotal)}</span>
                </li>
              ))}
            </ul>

            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Fitting &amp; programming</span>
              <span>Included</span>
            </div>
            <div className="summary-row">
              <span>Delivery (India only)</span>
              <span>Free (₹0)</span>
            </div>
            <div className="summary-row">
              <span>Taxes (GST)</span>
              <span>Included</span>
            </div>
            <div className="summary-row summary-row--total">
              <span>Total (INR)</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <p className="checkout-summary__note">
              Fitting and programming for hearing aids are included. We will arrange collection or
              local delivery after confirming your payment.
            </p>

            <ul className="summary-trust">
              <li>
                <ShieldCheck size={14} aria-hidden="true" /> Clinic-verified payments
              </li>
              <li>
                <Smartphone size={14} aria-hidden="true" /> Pay with any UPI app
              </li>
              <li>
                <Check size={14} aria-hidden="true" /> No account needed
              </li>
            </ul>

            <Link className="text-link" to="/cart">
              <ArrowLeft size={14} aria-hidden="true" /> Edit cart
            </Link>
            {settings.phone && (
              <a className="text-link" href={telHref(settings.phone)}>
                Questions? Call {settings.phone} <ArrowRight size={14} aria-hidden="true" />
              </a>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
