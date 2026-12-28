import { useEffect, useMemo, useState } from "react";
import api, { apiError, mediaUrl } from "../api";

const FIELDS = [
  { key: "legal_name", label: "Registered name", placeholder: "Legal entity name" },
  { key: "llpin", label: "LLPIN", placeholder: "LLPIN" },
  { key: "incorporated_on", label: "Incorporated on", placeholder: "Date of incorporation" },
  { key: "dpiit_no", label: "DPIIT Startup India no.", placeholder: "DPIIT certificate number" },
  { key: "dpiit_registered_on", label: "DPIIT recognised on", placeholder: "Date" },
  { key: "gstin", label: "GSTIN", placeholder: "GST number" },
  { key: "gst_registered_on", label: "GST registered on", placeholder: "Date" },
  { key: "udyam_no", label: "Udyam / MSME number", placeholder: "UDYAM-XX-00-0000000" },
  { key: "contact_name", label: "Clinician name", placeholder: "Clinician full name" },
  {
    key: "contact_title",
    label: "Clinician designation",
    placeholder: "Audiologist & Speech Language Pathologist",
  },
  { key: "rci_reg_no", label: "RCI registration no.", placeholder: "RCI registration number" },
  { key: "upisha_reg_no", label: "UPISHA registration no.", placeholder: "UPISHA registration number" },
  { key: "phone", label: "Clinic phone", placeholder: "+91 00000 00000" },
  { key: "email", label: "Clinic email", placeholder: "name@example.com" },
  { key: "whatsapp", label: "WhatsApp number", placeholder: "+910000000000" },
  { key: "hours", label: "Opening hours", placeholder: "Mon – Sat, 9:30 AM – 7:00 PM" },
  { key: "upi_id", label: "UPI ID", placeholder: "hearconnect@upi" },
  { key: "map_link", label: "Google Maps link", placeholder: "https://maps.google.com/..." },
  { key: "facebook", label: "Facebook page", placeholder: "https://facebook.com/..." },
  { key: "instagram", label: "Instagram profile", placeholder: "https://instagram.com/..." },
];

export default function AdminSettings() {
  const [form, setForm] = useState({});
  const [qrFile, setQrFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailNotice, setEmailNotice] = useState("");
  const [emailError, setEmailError] = useState("");

  const qrPreview = useMemo(() => (qrFile ? URL.createObjectURL(qrFile) : ""), [qrFile]);

  useEffect(() => {
    return () => {
      if (qrPreview) URL.revokeObjectURL(qrPreview);
    };
  }, [qrPreview]);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/settings")
      .then(({ data }) => {
        if (!cancelled) setForm(data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load settings."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    const payload = new FormData();
    FIELDS.forEach((field) => payload.append(field.key, form[field.key] ?? ""));
    payload.append("address", form.address ?? "");
    payload.append("registered_address", form.registered_address ?? "");
    if (qrFile) payload.append("payment_qr_image", qrFile);

    try {
      const { data } = await api.put("/admin/settings", payload);
      setForm(data);
      setQrFile(null);
      setNotice("Settings saved.");
    } catch (requestError) {
      setError(apiError(requestError, "Could not save settings."));
    } finally {
      setSaving(false);
    }
  }

  async function handleTestEmail() {
    setEmailNotice("");
    setEmailError("");
    setTestingEmail(true);
    try {
      const { data } = await api.post("/admin/test-email");
      setEmailNotice(`Test email sent to ${data.to}. Check that inbox in a minute.`);
    } catch (requestError) {
      setEmailError(apiError(requestError, "Could not send the test email."));
    } finally {
      setTestingEmail(false);
    }
  }

  if (loading) {
    return <div className="admin-page admin-card admin-empty">Loading settings…</div>;
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Settings</h1>
          <p className="admin-muted">Contact details, social links and the UPI QR used at checkout.</p>
        </div>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form className="admin-card admin-form" onSubmit={handleSubmit}>
        <h2>Contact &amp; social</h2>

        <div className="admin-grid-2">
          {FIELDS.map((field) => (
            <label className="admin-field" key={field.key}>
              <span>{field.label}</span>
              <input
                value={form[field.key] ?? ""}
                placeholder={field.placeholder}
                onChange={(event) => update(field.key, event.target.value)}
              />
            </label>
          ))}
        </div>

        <label className="admin-field">
          <span>Clinic address</span>
          <textarea
            rows="3"
            value={form.address ?? ""}
            onChange={(event) => update("address", event.target.value)}
          />
        </label>

        <label className="admin-field">
          <span>Registered office address</span>
          <textarea
            rows="3"
            value={form.registered_address ?? ""}
            onChange={(event) => update("registered_address", event.target.value)}
          />
        </label>

        <h2>Payment QR</h2>
        <p className="admin-muted">
          Shown on the payment page after checkout. Upload the UPI QR from your payment app.
        </p>

        <div className="admin-qr">
          {qrPreview || form.payment_qr_image ? (
            <img src={qrPreview || mediaUrl(form.payment_qr_image)} alt="Payment QR code" />
          ) : (
            <div className="admin-qr__empty">No QR uploaded yet</div>
          )}
          <div className="admin-field">
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setQrFile(event.target.files?.[0] || null)}
            />
            {qrFile && <span className="admin-muted">New QR selected: {qrFile.name}</span>}
          </div>
        </div>

        <div className="admin-form__actions">
          <button className="admin-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>

      <section className="admin-card admin-form">
        <h2>Email notifications</h2>
        <p className="admin-muted">
          Order updates, enquiry alerts and the contact form send email using the SMTP settings
          in server/.env. Website enquiries are always saved in Enquiries, even when email fails.
        </p>

        {emailNotice && <div className="admin-alert admin-alert--success">{emailNotice}</div>}
        {emailError && <div className="admin-alert admin-alert--error">{emailError}</div>}

        <div className="admin-form__actions">
          <button
            className="admin-button"
            type="button"
            onClick={handleTestEmail}
            disabled={testingEmail}
          >
            {testingEmail ? "Sending test email…" : "Send test email"}
          </button>
        </div>
      </section>
    </div>
  );
}
