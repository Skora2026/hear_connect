import { useEffect, useState } from "react";
import api, { apiError } from "../api";
import { formatDateTime } from "./orderStatus.js";

const PAGE_SIZE = 50;

const FILTERS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "closed", label: "Closed" },
];

const STATUS_LABELS = { new: "New", contacted: "Contacted", closed: "Closed" };

const SOURCE_LABELS = { contact: "Contact form", consultation: "Consultation booking" };

function statusBadge(status) {
  if (status === "new") return "admin-badge admin-badge--warn";
  if (status === "contacted") return "admin-badge admin-badge--success";
  return "admin-badge";
}

function EnquiryDrawer({ enquiry, busy, onClose, onStatus, onDelete }) {
  const telHref = `tel:${String(enquiry.phone || "").replace(/[^\d+]/g, "")}`;

  return (
    <div className="admin-drawer" role="dialog" aria-modal="true" aria-label="Enquiry details">
      <div className="admin-drawer__backdrop" onClick={onClose} />
      <aside className="admin-drawer__panel">
        <header className="admin-drawer__head">
          <div>
            <span className="admin-drawer__eyebrow">
              {SOURCE_LABELS[enquiry.source] || enquiry.source} ·{" "}
              {formatDateTime(enquiry.created_at)}
            </span>
            <h2>{enquiry.name}</h2>
          </div>
          <button
            className="admin-drawer__close"
            type="button"
            onClick={onClose}
            aria-label="Close enquiry"
          >
            ×
          </button>
        </header>

        <div className="admin-drawer__body">
          <div className="admin-order-badges">
            <span className={statusBadge(enquiry.status)}>
              {STATUS_LABELS[enquiry.status] || enquiry.status}
            </span>
            {enquiry.is_minor ? (
              <span className="admin-badge admin-badge--danger">
                Under 18 — guardian consent given
              </span>
            ) : null}
            <span
              className={
                enquiry.email_status === "sent"
                  ? "admin-badge admin-badge--success"
                  : "admin-badge"
              }
            >
              {enquiry.email_status === "sent"
                ? "Email sent to clinic"
                : "Email not sent — read it here"}
            </span>
          </div>

          <dl className="admin-detail-list">
            <dt>Phone</dt>
            <dd>
              <a href={telHref}>{enquiry.phone}</a>
            </dd>
            <dt>Email</dt>
            <dd>
              {enquiry.email ? (
                <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>
              ) : (
                <span className="admin-muted">Not given</span>
              )}
            </dd>
            <dt>Received</dt>
            <dd>{formatDateTime(enquiry.created_at)}</dd>
            <dt>Status</dt>
            <dd>{STATUS_LABELS[enquiry.status] || enquiry.status}</dd>
          </dl>

          <h3>Message</h3>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{enquiry.message}</p>

          <div className="admin-row-actions">
            <a className="admin-link-button" href={telHref}>
              Call {enquiry.phone}
            </a>
            {enquiry.email ? (
              <a className="admin-link-button" href={`mailto:${enquiry.email}`}>
                Email {enquiry.email}
              </a>
            ) : null}
          </div>
        </div>

        <div className="admin-drawer__actions">
          {enquiry.status !== "contacted" && (
            <button
              className="admin-button"
              type="button"
              disabled={busy}
              onClick={() => onStatus(enquiry, "contacted")}
            >
              Mark contacted
            </button>
          )}
          {enquiry.status !== "closed" && (
            <button
              className="admin-button"
              type="button"
              disabled={busy}
              onClick={() => onStatus(enquiry, "closed")}
            >
              Close enquiry
            </button>
          )}
          {enquiry.status !== "new" && (
            <button
              className="admin-link-button"
              type="button"
              disabled={busy}
              onClick={() => onStatus(enquiry, "new")}
            >
              Move back to New
            </button>
          )}
          <button
            className="admin-link-button admin-link-button--danger"
            type="button"
            disabled={busy}
            onClick={() => onDelete(enquiry)}
          >
            Delete
          </button>
        </div>
      </aside>
    </div>
  );
}

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState("all");
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  async function loadStats() {
    try {
      const { data } = await api.get("/admin/enquiries/stats");
      setStats(data || null);
      window.dispatchEvent(new Event("hc-enquiries-changed"));
    } catch {
      // The counts fall back to "—" if unavailable.
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (filter !== "all") params.set("status", filter);
    if (source) params.set("source", source);
    if (query.trim()) params.set("q", query.trim());

    async function loadEnquiries() {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/admin/enquiries?${params.toString()}`);
        if (cancelled) return;
        const rows = response.data || [];
        const headerTotal = Number(response.headers?.get?.("x-total-count"));
        setEnquiries(rows);
        setTotal(Number.isFinite(headerTotal) && headerTotal >= 0 ? headerTotal : rows.length);
      } catch (requestError) {
        if (!cancelled) setError(apiError(requestError, "Could not load enquiries."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEnquiries();
    return () => {
      cancelled = true;
    };
  }, [filter, source, query, page]);

  function chooseFilter(next) {
    setFilter(next);
    setPage(1);
  }

  async function handleStatus(enquiry, status) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(`/admin/enquiries/${enquiry.id}`, { status });
      setSelected(data);
      setEnquiries((current) =>
        filter !== "all" && filter !== data.status
          ? current.filter((row) => row.id !== data.id)
          : current.map((row) => (row.id === data.id ? data : row))
      );
      if (filter !== "all" && filter !== data.status) {
        setTotal((current) => Math.max(0, current - 1));
      }
      setNotice(`${enquiry.name} is marked as ${STATUS_LABELS[status].toLowerCase()}.`);
      loadStats();
    } catch (requestError) {
      setError(apiError(requestError, "Could not update this enquiry."));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(enquiry) {
    if (!window.confirm(`Delete the enquiry from "${enquiry.name}"? This cannot be undone.`)) {
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.delete(`/admin/enquiries/${enquiry.id}`);
      setSelected(null);
      setEnquiries((current) => current.filter((row) => row.id !== enquiry.id));
      setTotal((current) => Math.max(0, current - 1));
      setNotice(`Enquiry from ${enquiry.name} was deleted.`);
      loadStats();
    } catch (requestError) {
      setError(apiError(requestError, "Could not delete this enquiry."));
    } finally {
      setBusy(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Enquiries</h1>
          <p className="admin-muted">
            Messages from the contact form and consultation bookings on the website.
          </p>
        </div>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <div className="admin-stat-grid">
        <div className="admin-stat">
          <span>New enquiries</span>
          <strong>{stats?.new_enquiries ?? "—"}</strong>
          <small>Waiting for a reply</small>
        </div>
        <div className="admin-stat">
          <span>Consultation bookings</span>
          <strong>{stats?.new_consultations ?? "—"}</strong>
          <small>New booking requests</small>
        </div>
        <div className="admin-stat">
          <span>All enquiries</span>
          <strong>{stats?.total_enquiries ?? "—"}</strong>
          <small>Kept until you delete them</small>
        </div>
      </div>

      <div className="admin-orders-bar">
        <div className="admin-filter-pills" role="group" aria-label="Filter enquiries">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={item.key === filter ? "admin-filter-pill is-active" : "admin-filter-pill"}
              onClick={() => chooseFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="admin-row-actions">
          <select
            className="admin-orders-search"
            value={source}
            onChange={(event) => {
              setSource(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by source"
          >
            <option value="">All sources</option>
            <option value="consultation">Consultation bookings</option>
            <option value="contact">Contact form</option>
          </select>
          <input
            className="admin-orders-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, phone, email or message"
            aria-label="Search enquiries"
          />
        </div>
      </div>

      {loading ? (
        <div className="admin-card admin-empty">Loading enquiries…</div>
      ) : enquiries.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>
            {filter === "all" && !source && !query.trim()
              ? "No enquiries yet. Messages sent from the Contact page and consultation bookings will show here."
              : "No enquiries match this filter."}
          </p>
        </div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>From</th>
                <th>Source</th>
                <th>Message</th>
                <th>Status</th>
                <th>Received</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {enquiries.map((enquiry) => (
                <tr key={enquiry.id}>
                  <td>
                    <div className="admin-order-customer">
                      <strong>{enquiry.name}</strong>
                      <span className="admin-muted">{enquiry.phone}</span>
                    </div>
                  </td>
                  <td>
                    <span className="admin-pill">
                      {SOURCE_LABELS[enquiry.source] || enquiry.source}
                    </span>
                  </td>
                  <td>
                    <div className="admin-clamp">{enquiry.message}</div>
                  </td>
                  <td>
                    <span className={statusBadge(enquiry.status)}>
                      {STATUS_LABELS[enquiry.status] || enquiry.status}
                    </span>
                  </td>
                  <td>{formatDateTime(enquiry.created_at)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        className="admin-link-button"
                        type="button"
                        onClick={() => setSelected(enquiry)}
                      >
                        Open
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="admin-pagination">
          <span className="admin-muted">
            Page {page} of {totalPages} ({total} enquiries)
          </span>
          <div className="admin-row-actions">
            <button
              type="button"
              className="admin-filter-pill"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="admin-filter-pill"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selected && (
        <EnquiryDrawer
          enquiry={selected}
          busy={busy}
          onClose={() => setSelected(null)}
          onStatus={handleStatus}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
