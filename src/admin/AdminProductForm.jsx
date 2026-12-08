import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { apiError, mediaUrl } from "../api";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  mrp: "",
  stock: "",
  category: "",
  brand: "",
  style: "",
  battery: "",
  tech_levels: "",
  hearing_loss: "",
  features: "",
  is_active: true,
};

export default function AdminProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [existingImages, setExistingImages] = useState([]);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const previews = useMemo(() => files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })), [files]);

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [previews]);

  useEffect(() => {
    if (!isEdit) return;

    let cancelled = false;
    api
      .get(`/admin/products/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        setForm({
          name: data.name || "",
          slug: data.slug || "",
          description: data.description || "",
          price: String(data.price ?? ""),
          mrp: data.mrp == null ? "" : String(data.mrp),
          stock: String(data.stock ?? ""),
          category: data.category || "",
          brand: data.brand || "",
          style: data.style || "",
          battery: data.battery || "",
          tech_levels: data.tech_levels || "",
          hearing_loss: data.hearing_loss || "",
          features: data.features || "",
          is_active: Boolean(data.is_active),
        });
        setExistingImages(data.images);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this product."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function toggleRemove(imageId) {
    setRemovedImageIds((current) =>
      current.includes(imageId) ? current.filter((item) => item !== imageId) : [...current, imageId]
    );
  }

  function handleFiles(event) {
    const chosen = Array.from(event.target.files || []);
    setFiles(chosen.slice(0, 6));
    event.target.value = "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const payload = new FormData();
    payload.append("name", form.name);
    payload.append("slug", form.slug);
    payload.append("description", form.description);
    payload.append("price", form.price);
    payload.append("mrp", form.mrp);
    payload.append("stock", form.stock);
    payload.append("category", form.category);
    payload.append("brand", form.brand);
    payload.append("style", form.style);
    payload.append("battery", form.battery);
    payload.append("tech_levels", form.tech_levels);
    payload.append("hearing_loss", form.hearing_loss);
    payload.append("features", form.features);
    payload.append("is_active", form.is_active ? "1" : "0");
    files.forEach((file) => payload.append("images", file));
    if (removedImageIds.length) payload.append("removeImageIds", JSON.stringify(removedImageIds));

    try {
      if (isEdit) {
        await api.put(`/admin/products/${id}`, payload);
      } else {
        await api.post("/admin/products", payload);
      }
      navigate("/admin/products", { state: { notice: isEdit ? "Product updated." : "Product added." } });
    } catch (requestError) {
      setError(apiError(requestError, "Could not save this product."));
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="admin-page admin-card admin-empty">Loading product…</div>;
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <Link className="admin-back-link" to="/admin/products">
            ← Products
          </Link>
          <h1>{isEdit ? "Edit product" : "Add product"}</h1>
        </div>
      </header>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <form className="admin-card admin-form" onSubmit={handleSubmit}>
        <div className="admin-grid-2">
          <label className="admin-field">
            <span>Name *</span>
            <input value={form.name} onChange={(event) => update("name", event.target.value)} required />
          </label>

          <label className="admin-field">
            <span>Slug</span>
            <input
              value={form.slug}
              onChange={(event) => update("slug", event.target.value)}
              placeholder="Generated from the name if left blank"
            />
          </label>

          <label className="admin-field">
            <span>Price (₹) *</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              required
            />
            <small className="admin-muted">Leave at 0 to show “Price on request” on the storefront.</small>
          </label>

          <label className="admin-field">
            <span>MRP (₹)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.mrp}
              onChange={(event) => update("mrp", event.target.value)}
            />
          </label>

          <label className="admin-field">
            <span>Stock *</span>
            <input
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={(event) => update("stock", event.target.value)}
              required
            />
          </label>

          <label className="admin-field">
            <span>Category</span>
            <input
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
              placeholder="Hearing Aids"
            />
          </label>

          <label className="admin-field">
            <span>Brand</span>
            <input
              value={form.brand}
              onChange={(event) => update("brand", event.target.value)}
              placeholder="Unitron or Phonak"
            />
          </label>

          <label className="admin-field">
            <span>Style</span>
            <input
              value={form.style}
              onChange={(event) => update("style", event.target.value)}
              placeholder="Receiver-in-canal (RIC), rechargeable"
            />
          </label>

          <label className="admin-field">
            <span>Battery</span>
            <input
              value={form.battery}
              onChange={(event) => update("battery", event.target.value)}
              placeholder="Rechargeable lithium-ion, about 24 hours"
            />
          </label>

          <label className="admin-field">
            <span>Technology levels</span>
            <input
              value={form.tech_levels}
              onChange={(event) => update("tech_levels", event.target.value)}
              placeholder="V9, V7, V5, V3, V1"
            />
          </label>

          <label className="admin-field">
            <span>Hearing loss range</span>
            <input
              value={form.hearing_loss}
              onChange={(event) => update("hearing_loss", event.target.value)}
              placeholder="Mild to profound"
            />
          </label>
        </div>

        <label className="admin-field">
          <span>Description</span>
          <textarea
            rows="6"
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
          />
        </label>

        <label className="admin-field">
          <span>Key features</span>
          <textarea
            rows="3"
            value={form.features}
            onChange={(event) => update("features", event.target.value)}
            placeholder="Separate with semicolons: AutoFocus 360; HyperFocus; IP68"
          />
        </label>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(event) => update("is_active", event.target.checked)}
          />
          <span>Show this product on the website</span>
        </label>

        <div className="admin-field">
          <span>Images</span>
          <p className="admin-muted">JPG, PNG, WebP or GIF · up to 5 MB each · 6 per upload.</p>

          {existingImages.length > 0 && (
            <div className="admin-image-grid">
              {existingImages.map((image) => {
                const marked = removedImageIds.includes(image.id);
                return (
                  <div key={image.id} className={marked ? "admin-image is-removed" : "admin-image"}>
                    <img src={mediaUrl(image.url)} alt="" />
                    <button className="admin-link-button" type="button" onClick={() => toggleRemove(image.id)}>
                      {marked ? "Keep" : "Remove"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <input type="file" accept="image/*" multiple onChange={handleFiles} />

          {previews.length > 0 && (
            <div className="admin-image-grid">
              {previews.map((preview) => (
                <div key={preview.url} className="admin-image admin-image--new">
                  <img src={preview.url} alt="" />
                  <span className="admin-muted">{preview.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-form__actions">
          <button className="admin-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add product"}
          </button>
          <Link className="admin-link-button" to="/admin/products">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
