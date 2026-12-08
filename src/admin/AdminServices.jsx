import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { apiError, mediaUrl } from "../api";

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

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

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Services</h1>
          <p className="admin-muted">
            The assessment, therapy and ear-care services shown on the website.
          </p>
        </div>
        <Link className="admin-button" to="/admin/services/new">
          Add service
        </Link>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <div className="admin-card admin-empty">Loading services…</div>
      ) : services.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>No services yet.</p>
          <Link className="admin-button" to="/admin/services/new">
            Add your first service
          </Link>
        </div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Description</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td>
                    <div className="admin-product-cell">
                      {service.image ? (
                        <img src={mediaUrl(service.image)} alt="" />
                      ) : (
                        <span className="admin-thumb-empty">No image</span>
                      )}
                      <strong>{service.title}</strong>
                    </div>
                  </td>
                  <td>
                    <span className="admin-clamp">{service.description || "—"}</span>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <Link className="admin-link-button" to={`/admin/services/${service.id}`}>
                        Edit
                      </Link>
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
    </div>
  );
}
