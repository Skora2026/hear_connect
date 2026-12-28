import { useEffect, useMemo, useRef, useState } from "react";
import api, { apiError, mediaUrl } from "../api";
import { slugify } from "../content.js";

const EMPTY = {
  title: "",
  slug: "",
  category: "Audiology",
  summary: "",
  description: "",
  highlights: "",
  price_note: "",
  image_alt: "",
  sort_order: "0",
  is_active: true,
};

export default function AdminServiceEditor({ serviceId, onClose, onSaved }) {
  const isEdit = Boolean(serviceId);
  const panelRef = useRef(null);

  const [form, setForm] = useState(EMPTY);
  const [existingImage, setExistingImage] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!isEdit) return undefined;

    let cancelled = false;
    api
      .get(`/admin/services/${serviceId}`)
      .then(({ data }) => {
        if (cancelled) return;
        setForm({
          title: data.title || "",
          slug: data.slug || "",
          category: data.category || "Audiology",
          summary: data.summary || "",
          description: data.description || "",
          highlights: data.highlights || "",
          price_note: data.price_note || "",
          image_alt: data.image_alt || "",
          sort_order: String(data.sort_order ?? 0),
          is_active: Boolean(data.is_active),
        });
        setExistingImage(data.image || "");
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this service."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [serviceId, isEdit]);

  function update(key, value) {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "title" && !current.slug) next.slug = slugify(value);
      return next;
    });
  }

  function handleFile(event) {
    setFile(event.target.files?.[0] || null);
    event.target.value = "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const payload = new FormData();
    payload.append("title", form.title);
    payload.append("slug", form.slug || slugify(form.title));
    payload.append("category", form.category);
    payload.append("summary", form.summary);
    payload.append("description", form.description);
    payload.append("highlights", form.highlights);
    payload.append("price_note", form.price_note);
    payload.append("image_alt", form.image_alt);
    payload.append("sort_order", form.sort_order);
    payload.append("is_active", form.is_active ? "1" : "0");
    if (file) payload.append("image", file);

    try {
      const { data } = isEdit
        ? await api.put(`/admin/services/${serviceId}`, payload)
        : await api.post("/admin/services", payload);
      onSaved?.(data, isEdit ? "Service updated." : "Service added.");
    } catch (requestError) {
      setError(apiError(requestError, "Could not save this service."));
      setSaving(false);
    }
  }

  return (
    <div className="admin-drawer" role="presentation">
      <button
        type="button"
        className="admin-drawer__backdrop"
        aria-label="Close service editor"
        onClick={onClose}
      />
      <section
        className="admin-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-editor-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <header className="admin-drawer__head">
          <div>
            <span className="admin-drawer__eyebrow">Services</span>
            <h2 id="service-editor-title">{isEdit ? "Edit service" : "Add service"}</h2>
          </div>
          <button className="admin-drawer__close" type="button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {error && <div className="admin-alert admin-alert--error">{error}</div>}

        {loading ? (
          <div className="admin-empty">Loading service…</div>
        ) : (
          <form className="admin-drawer__body admin-form" onSubmit={handleSubmit}>
            <label className="admin-field">
              <span>Title *</span>
              <input
                value={form.title}
                onChange={(event) => update("title", event.target.value)}
                placeholder="Comprehensive Hearing Assessment"
                required
              />
            </label>

            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Slug</span>
                <input
                  value={form.slug}
                  onChange={(event) => update("slug", slugify(event.target.value))}
                  placeholder="comprehensive-hearing-assessment"
                />
                <small className="admin-muted">Public URL: /services/{form.slug || "…"}</small>
              </label>

              <label className="admin-field">
                <span>Category</span>
                <select
                  value={form.category}
                  onChange={(event) => update("category", event.target.value)}
                >
                  <option>Audiology</option>
                  <option>Speech Therapy</option>
                </select>
              </label>
            </div>

            <label className="admin-field">
              <span>Card summary</span>
              <textarea
                rows="2"
                value={form.summary}
                onChange={(event) => update("summary", event.target.value)}
                placeholder="One or two sentences for the services grid."
              />
            </label>

            <label className="admin-field">
              <span>Full description</span>
              <textarea
                rows="7"
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                placeholder="What the appointment includes, how long it takes and who it is for."
              />
              <small className="admin-muted">Leave a blank line between paragraphs.</small>
            </label>

            <label className="admin-field">
              <span>What&apos;s included (one per line)</span>
              <textarea
                rows="5"
                value={form.highlights}
                onChange={(event) => update("highlights", event.target.value)}
                placeholder={"Otoscopy and case history\nPure-tone audiometry\nPrinted audiogram"}
              />
            </label>

            <div className="admin-grid-2">
              <label className="admin-field">
                <span>Duration / fee note</span>
                <input
                  value={form.price_note}
                  onChange={(event) => update("price_note", event.target.value)}
                  placeholder="Usually 30–60 minutes in clinic."
                />
              </label>
              <label className="admin-field">
                <span>Order</span>
                <input
                  type="number"
                  value={form.sort_order}
                  onChange={(event) => update("sort_order", event.target.value)}
                />
              </label>
            </div>

            <div className="admin-field">
              <span>Image</span>
              <p className="admin-muted">JPG, PNG, WebP or GIF · up to 5 MB. A new image replaces the old one.</p>

              {(preview || existingImage) && (
                <div className="admin-image-grid">
                  <div className={preview ? "admin-image admin-image--new" : "admin-image"}>
                    <img src={preview || mediaUrl(existingImage)} alt="" />
                  </div>
                </div>
              )}

              <input type="file" accept="image/*" onChange={handleFile} />
              {file && <span className="admin-muted">New image selected: {file.name}</span>}
            </div>

            <label className="admin-field">
              <span>Image alt text</span>
              <input
                value={form.image_alt}
                onChange={(event) => update("image_alt", event.target.value)}
                placeholder="Comprehensive hearing assessment"
              />
            </label>

            <label className="admin-check">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => update("is_active", event.target.checked)}
              />
              <span>Show this service on the website</span>
            </label>

            <div className="admin-drawer__actions">
              <button className="admin-button" type="submit" disabled={saving}>
                {saving ? "Saving…" : isEdit ? "Save changes" : "Add service"}
              </button>
              <button className="admin-link-button" type="button" onClick={onClose}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
