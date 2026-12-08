import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { apiError, mediaUrl } from "../api";
import { formatPrice } from "../format.js";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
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
              {products.map((product) => (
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
        </div>
      )}
    </div>
  );
}
