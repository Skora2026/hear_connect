import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { apiError, mediaUrl } from "../api";

const EMPTY = { title: "", description: "" };

export default function AdminServiceForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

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
    if (!isEdit) return;

    let cancelled = false;
    api
      .get(`/admin/services/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        setForm({ title: data.title || "", description: data.description || "" });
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
  }, [id, isEdit]);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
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
    payload.append("description", form.description);
    if (file) payload.append("image", file);

    try {
      if (isEdit) {
        await api.put(`/admin/services/${id}`, payload);
      } else {
        await api.post("/admin/services", payload);
      }
      navigate("/admin/services", {
        state: { notice: isEdit ? "Service updated." : "Service added." },
      });
    } catch (requestError) {
      setError(apiError(requestError, "Could not save this service."));
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="admin-page admin-card admin-empty">Loading service…</div>;
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <Link className="admin-back-link" to="/admin/services">
            ← Services
          </Link>
          <h1>{isEdit ? "Edit service" : "Add service"}</h1>
        </div>
      </header>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form className="admin-card admin-form" onSubmit={handleSubmit}>
        <label className="admin-field">
          <span>Title *</span>
          <input
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="Hearing Assessment & Audiometry"
            required
          />
        </label>

        <label className="admin-field">
          <span>Description</span>
          <textarea
            rows="6"
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="What the service includes, how long it takes and who it is for."
          />
        </label>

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

        <div className="admin-form__actions">
          <button className="admin-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add service"}
          </button>
          <Link className="admin-link-button" to="/admin/services">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
