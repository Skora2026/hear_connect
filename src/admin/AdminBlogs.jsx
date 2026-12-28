import { useEffect, useMemo, useState } from "react";
import api, { apiError, mediaUrl } from "../api";
import { formatPostDate } from "../content.js";
import AdminPostEditor from "./AdminPostEditor.jsx";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "blog", label: "Blog" },
  { id: "page", label: "Pages" },
];

export default function AdminBlogs() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editorId, setEditorId] = useState(undefined);

  async function loadPosts() {
    const { data } = await api.get("/admin/posts");
    setPosts(data || []);
  }

  useEffect(() => {
    let cancelled = false;
    api
      .get("/admin/posts")
      .then(({ data }) => {
        if (!cancelled) setPosts(data || []);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load content."));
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
    return posts.filter((post) => {
      if (filter !== "all" && post.content_type !== filter) return false;
      if (!term) return true;
      return (
        post.title.toLowerCase().includes(term) ||
        post.slug.toLowerCase().includes(term) ||
        (post.meta_keywords || "").toLowerCase().includes(term)
      );
    });
  }, [posts, query, filter]);

  async function handleDelete(post) {
    if (!window.confirm(`Delete "${post.title}"? This removes its image too.`)) return;

    setBusyId(post.id);
    setNotice("");
    setError("");
    try {
      await api.delete(`/admin/posts/${post.id}`);
      setPosts((current) => current.filter((item) => item.id !== post.id));
      setNotice(`"${post.title}" was deleted.`);
    } catch (requestError) {
      setError(apiError(requestError, "Could not delete this content."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaved(saved, message) {
    setEditorId(undefined);
    setError("");
    setNotice(message);
    try {
      await loadPosts();
    } catch {
      setPosts((current) => {
        const exists = current.some((item) => item.id === saved.id);
        return exists
          ? current.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...current];
      });
    }
  }

  const publicPath = (post) =>
    post.content_type === "page" ? `/${post.slug}` : `/blogs/${post.slug}`;

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Blog &amp; pages</h1>
          <p className="admin-muted">
            Articles published under /blogs/ and standalone pages published at the site root.
          </p>
        </div>
        <button className="admin-button" type="button" onClick={() => setEditorId(null)}>
          New content
        </button>
      </header>

      {notice && <div className="admin-alert admin-alert--success">{notice}</div>}
      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <div className="admin-card admin-empty">Loading content…</div>
      ) : posts.length === 0 ? (
        <div className="admin-card admin-empty">
          <p>No articles or pages yet.</p>
          <button className="admin-button" type="button" onClick={() => setEditorId(null)}>
            Create the first article
          </button>
        </div>
      ) : (
        <div className="admin-card admin-table-wrap">
          <div className="admin-toolbar">
            <div className="content-filters admin-filters">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={filter === item.id ? "is-active" : ""}
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              className="admin-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, slug or keywords…"
              type="search"
            />
            <span className="admin-muted">{visible.length} shown</span>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Content</th>
                <th>Type</th>
                <th>Published</th>
                <th>Updated</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((post) => (
                <tr key={post.id}>
                  <td>
                    <div className="admin-product-cell">
                      {post.image ? (
                        <img src={mediaUrl(post.image)} alt="" />
                      ) : (
                        <span className="admin-thumb-empty">No image</span>
                      )}
                      <div>
                        <strong>{post.title}</strong>
                        <small className="admin-muted">{publicPath(post)}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="admin-pill">
                      {post.content_type === "page" ? "Page" : "Blog"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={post.is_published ? "admin-pill admin-pill--ok" : "admin-pill"}
                    >
                      {post.is_published ? "Live" : "Draft"}
                    </span>
                  </td>
                  <td>{formatPostDate(post.updated_at || post.created_at) || "—"}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        className="admin-link-button"
                        type="button"
                        onClick={() => setEditorId(post.id)}
                      >
                        Edit
                      </button>
                      {post.is_published ? (
                        <a
                          className="admin-link-button"
                          href={publicPath(post)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View
                        </a>
                      ) : null}
                      <button
                        className="admin-link-button admin-link-button--danger"
                        type="button"
                        onClick={() => handleDelete(post)}
                        disabled={busyId === post.id}
                      >
                        {busyId === post.id ? "Deleting…" : "Delete"}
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
        <AdminPostEditor
          postId={editorId}
          onClose={() => setEditorId(undefined)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
