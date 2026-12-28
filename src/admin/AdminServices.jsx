import { useEffect, useMemo, useState } from "react";
import api, { apiError, mediaUrl } from "../api";
import AdminServiceEditor from "./AdminServiceEditor.jsx";

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [editorId, setEditorId] = useState(undefined);

  async function loadServices() {
    const { data } = await api.get("/admin/services");
    setServices(data || []);
  }

  useEffect(() => {
    let cancelled = false;
    api
      .get("/admin/services")
      .then(({ data }) => {
        if (!cancelled) setServices(data || []);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load services."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return services;
    return services.filter(
      (service) =>
        service.title.toLowerCase().includes(term) ||
        (service.category || "").toLowerCase().includes(term)
    );
  }, [services, query]);

  async function handleDelete(service) {
    if (!window.confirm(`Delete "${service.title}"? This removes its image too.`)) return;

    setBusyId(service.id);
    setNotice("");
    setError("");
    try {
      await api.delete(`/admin/services/${service.id}`);
      setServices((current) => current.filter((item) => item.id !== service.id));
      setNotice(`"${service.title}" was deleted.`);
    } catch (requestError) {
      setError(apiError(requestError, "Could not delete this service."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaved(saved, message) {
    setEditorId(undefined);
    setError("");
    setNotice(message);
    try {
      await loadServices();
    } catch {
      // Keep the row from the save response even if the refresh fails.
      setServices((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [...current, saved];
      });
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Services</h1>
          <p className="admin-muted">
            The assessment, therapy and ear-care services shown on the website.
          </p>
        </div>
        <button className="admin-button" type="button" onClick={() => setEditorId(null)}>
          Add service
        </button>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <div className="admin-card admin-empty">Loading services…</div>
      ) : services.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>No services yet.</p>
          <button className="admin-button" type="button" onClick={() => setEditorId(null)}>
            Add your first service
          </button>
        </div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <div className="admin-toolbar">
            <input
              className="admin-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search services…"
              type="search"
            />
            <span className="admin-muted">{visible.length} shown</span>
          </div>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Summary</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((service) => (
                <tr key={service.id}>
                  <td>
                    <div className="admin-product-cell">
                      {service.image ? (
                        <img src={mediaUrl(service.image)} alt="" />
                      ) : (
                        <span className="admin-thumb-empty">No image</span>
                      )}
                      <div>
                        <strong>{service.title}</strong>
                        <small className="admin-muted">/services/{service.slug}</small>
                      </div>
                    </div>
                  </td>
                  <td>{service.category}</td>
                  <td>
                    <span className="admin-clamp">{service.summary || "—"}</span>
                  </td>
                  <td>
                    <span className={service.is_active ? "admin-pill admin-pill--ok" : "admin-pill"}>
                      {service.is_active ? "Live" : "Hidden"}
                    </span>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        className="admin-link-button"
                        type="button"
                        onClick={() => setEditorId(service.id)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-link-button admin-link-button--danger"
                        type="button"
                        onClick={() => handleDelete(service)}
                        disabled={busyId === service.id}
                      >
                        {busyId === service.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editorId !== undefined && (
        <AdminServiceEditor
          serviceId={editorId}
          onClose={() => setEditorId(undefined)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
