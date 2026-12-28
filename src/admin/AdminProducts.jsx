import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { apiError, mediaUrl } from "../api";
import { formatPrice } from "../format.js";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  async function loadProducts() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/products");
      setProducts(data);
    } catch (requestError) {
      setError(apiError(requestError, "Could not load products."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter((product) => {
      if (statusFilter === "active" && !product.is_active) return false;
      if (statusFilter === "hidden" && product.is_active) return false;
      if (statusFilter === "out" && Number(product.stock) > 0) return false;
      if (!term) return true;
      return [product.name, product.slug, product.category, product.brand || ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [products, query, statusFilter]);

  const outOfStock = products.filter((product) => Number(product.stock) === 0).length;

  async function handleToggle(product) {
    setBusyId(product.id);
    setNotice("");
    setError("");
    try {
      const { data } = await api.patch(`/admin/products/${product.id}/status`, {
        is_active: !product.is_active,
      });
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_active: data.is_active } : item
        )
      );
      setNotice(
        `"${product.name}" is now ${data.is_active ? "visible on the website" : "hidden from the website"}.`
      );
    } catch (requestError) {
      setError(apiError(requestError, "Could not change this product's status."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? This removes its images too.`)) return;

    setBusyId(product.id);
    setNotice("");
    setError("");
    try {
      await api.delete(`/admin/products/${product.id}`);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setNotice(`"${product.name}" was deleted.`);
    } catch (requestError) {
      setError(apiError(requestError, "Could not delete this product."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Products</h1>
          <p className="admin-muted">Hearing aids, accessories and therapy kits sold on the website.</p>
        </div>
        <Link className="admin-button" to="/admin/products/new">
          Add product
        </Link>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <div className="admin-card admin-empty">Loading products…</div>
      ) : products.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>No products yet.</p>
          <Link className="admin-button" to="/admin/products/new">
            Add your first product
          </Link>
        </div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <div className="admin-toolbar">
            <div className="admin-filter-pills" role="group" aria-label="Filter products">
              {[
                { key: "all", label: "All" },
                { key: "active", label: "Shown" },
                { key: "hidden", label: "Hidden" },
                { key: "out", label: `Out of stock${outOfStock ? ` (${outOfStock})` : ""}` },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={item.key === statusFilter ? "admin-filter-pill is-active" : "admin-filter-pill"}
                  onClick={() => setStatusFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              className="admin-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, category or brand…"
              aria-label="Search products"
            />
            <span className="admin-muted">{visible.length} shown</span>
          </div>

          {visible.length === 0 ? (
            <div className="admin-empty">
              <p>No products match this search or filter.</p>
            </div>
          ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="admin-product-cell">
                      {product.images[0] ? (
                        <img src={mediaUrl(product.images[0].url)} alt="" />
                      ) : (
                        <span className="admin-thumb-empty">No image</span>
                      )}
                      <div>
                        <strong>{product.name}</strong>
                        <span className="admin-muted">/{product.slug}</span>
                      </div>
                    </div>
                  </td>
                  <td>{product.category}</td>
                  <td>
                    {Number(product.price) > 0 ? (
                      formatPrice(product.price)
                    ) : (
                      <span className="admin-badge">On request</span>
                    )}
                    {product.mrp ? <span className="admin-muted"> · MRP {formatPrice(product.mrp)}</span> : null}
                  </td>
                  <td>
                    <span className={product.stock === 0 ? "admin-badge admin-badge--danger" : ""}>
                      {product.stock}
                    </span>
                  </td>
                  <td>
                    <span className={product.is_active ? "admin-badge admin-badge--success" : "admin-badge"}>
                      {product.is_active ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        className="admin-link-button"
                        type="button"
                        onClick={() => handleToggle(product)}
                        disabled={busyId === product.id}
                      >
                        {product.is_active ? "Hide" : "Show"}
                      </button>
                      <Link className="admin-link-button" to={`/admin/products/${product.id}`}>
                        Edit
                      </Link>
                      <button
                        className="admin-link-button admin-link-button--danger"
                        type="button"
                        onClick={() => handleDelete(product)}
                        disabled={busyId === product.id}
                      >
                        {busyId === product.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      )}
    </div>
  );
}
