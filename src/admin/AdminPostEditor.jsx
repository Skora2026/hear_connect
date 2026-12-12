import { useEffect, useMemo, useRef, useState } from "react";
import api, { apiError, mediaUrl } from "../api";
import { htmlTextLength, sanitizeRichHtml, slugify } from "../content.js";

const EMPTY = {
  title: "",
  slug: "",
  content_type: "blog",
  excerpt: "",
  content: "",
  image: "",
  image_alt: "",
  meta_title: "",
  meta_description: "",
  meta_keywords: "",
  canonical_url: "",
  is_published: true,
};

const TABS = ["Title & Content", "Featured Media", "SEO Settings"];
const META_TITLE_LIMIT = 60;
const META_DESCRIPTION_LIMIT = 160;
const CANONICAL_LIMIT = 500;

function plainText(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function Counter({ value, limit }) {
  const length = value.length;
  const over = length > limit;
  const width = Math.min(100, Math.round((length / limit) * 100));
  return (
    <div className={`admin-counter ${over ? "is-over" : ""}`}>
      <span>
        {length}/{limit}
      </span>
      <span className="admin-counter__track" aria-hidden="true">
        <span style={{ width: `${width}%` }} />
      </span>
    </div>
  );
}

export default function AdminPostEditor({ postId, onClose, onSaved }) {
  const isEdit = Boolean(postId);
  const panelRef = useRef(null);
  const contentRef = useRef(null);
  const contentLoaded = useRef(false);
  const noticeTimer = useRef(null);

  const [form, setForm] = useState(EMPTY);
  const [activeTab, setActiveTab] = useState(0);
  const [slugLocked, setSlugLocked] = useState(isEdit);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState(null);
  const [cleaning, setCleaning] = useState(false);
  const [error, setError] = useState("");

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const prefix = form.content_type === "page" ? "/" : "/blogs/";
  const slugPreview = `${window.location.origin}${prefix}${form.slug || "your-slug"}`;
  const selfCanonical = `${window.location.origin}${prefix}${form.slug || "your-slug"}`;

  const generatedDescription = useMemo(
    () => plainText(form.excerpt || form.content).slice(0, 160),
    [form.excerpt, form.content]
  );
  const snippetTitle = form.meta_title || form.title || "Untitled content";
  const snippetDescription = form.meta_description || generatedDescription;
  const snippetPath = `${prefix}${form.slug || "your-slug"}`;

  useEffect(() => {
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    };
  }, []);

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
      .get(`/admin/posts/${postId}`)
      .then(({ data }) => {
        if (cancelled) return;
        setForm({
          title: data.title || "",
          slug: data.slug || "",
          content_type: data.content_type === "page" ? "page" : "blog",
          excerpt: data.excerpt || "",
          content: data.content || "",
          image: data.image || "",
          image_alt: data.image_alt || "",
          meta_title: data.meta_title || "",
          meta_description: data.meta_description || "",
          meta_keywords: data.meta_keywords || "",
          canonical_url: data.canonical_url || "",
          is_published: Boolean(data.is_published),
        });
        setSlugLocked(Boolean(data.slug));
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this content."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postId, isEdit]);

  useEffect(() => {
    if (loading || contentLoaded.current) return;
    if (contentRef.current) {
      contentRef.current.innerHTML = form.content || "";
      contentLoaded.current = true;
    }
  }, [loading, form.content]);

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateTitle(value) {
    setForm((current) => ({
      ...current,
      title: value,
      slug: slugLocked ? current.slug : slugify(value),
    }));
  }

  function toggleSlugLock() {
    if (slugLocked) {
      setSlugLocked(false);
      setForm((current) => ({ ...current, slug: slugify(current.title) }));
    } else {
      setSlugLocked(true);
    }
  }

  function showCleaningNotice() {
    setCleaning(true);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setCleaning(false), 1400);
  }

  function syncContent() {
    if (!contentRef.current) return;
    update("content", contentRef.current.innerHTML);
  }

  function exec(command, value = null) {
    contentRef.current?.focus();
    document.execCommand(command, false, value);
    syncContent();
  }

  function handlePaste(event) {
    event.preventDefault();
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");

    if (!html && !text) return;
    showCleaningNotice();

    const cleaned = html ? sanitizeRichHtml(html) : "";
    if (cleaned) {
      document.execCommand("insertHTML", false, cleaned);
    } else if (text) {
      document.execCommand("insertText", false, text);
    }
    syncContent();
  }

  function handleFile(event) {
    const chosen = event.target.files?.[0] || null;
    event.target.value = "";
    if (chosen) setFile(chosen);
  }

  function clearImage() {
    setFile(null);
    update("image", "");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (form.title.trim().length < 2) {
      setError("Add a title before saving.");
      setActiveTab(0);
      return;
    }
    if (htmlTextLength(contentRef.current?.innerHTML || form.content) === 0) {
      setError("Add some article content before saving.");
      setActiveTab(0);
      return;
    }

    setSaving(true);
    const payload = new FormData();
    payload.append("title", form.title);
    payload.append("slug", form.slug || slugify(form.title));
    payload.append("content_type", form.content_type);
    payload.append("excerpt", form.excerpt);
    payload.append("content", contentRef.current?.innerHTML || form.content);
    payload.append("image_url", file ? "" : form.image);
    payload.append("image_alt", form.image_alt);
    payload.append("meta_title", form.meta_title);
    payload.append("meta_description", form.meta_description);
    payload.append("meta_keywords", form.meta_keywords);
    payload.append("canonical_url", form.canonical_url);
    payload.append("is_published", form.is_published ? "1" : "0");
    if (file) payload.append("image", file);

    try {
      const { data } = isEdit
        ? await api.put(`/admin/posts/${postId}`, payload)
        : await api.post("/admin/posts", payload);
      onSaved?.(data, isEdit ? "Content updated." : "Content published.");
    } catch (requestError) {
      setError(apiError(requestError, "Could not save this content."));
      setSaving(false);
    }
  }

  const contentCount = htmlTextLength(form.content);

  return (
    <div className="admin-drawer" role="presentation">
      <button
        type="button"
        className="admin-drawer__backdrop"
        aria-label="Close editor"
        onClick={onClose}
      />
      <section
        className="admin-drawer__panel admin-drawer__panel--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-editor-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <header className="admin-drawer__head">
          <div>
            <span className="admin-drawer__eyebrow">Content</span>
            <h2 id="post-editor-title">{isEdit ? "Edit content" : "New content"}</h2>
          </div>
          <button className="admin-drawer__close" type="button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {error && <div className="admin-alert admin-alert--error">{error}</div>}

        {loading ? (
          <div className="admin-empty">Loading content…</div>
        ) : (
          <>
            <div className="admin-drawer__tabs" role="tablist" aria-label="Content editor sections">
              {TABS.map((tab, index) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === index}
                  className={activeTab === index ? "is-active" : ""}
                  onClick={() => setActiveTab(index)}
                >
                  {tab}
                </button>
              ))}
            </div>

            <form className="admin-drawer__body" onSubmit={handleSubmit}>
              {/* ---------------- Tab 1: Title & Content ---------------- */}
              <div className="admin-tab-panel" hidden={activeTab !== 0}>
                <label className="admin-field">
                  <span>
                    Content type <em className="admin-required">*</em>
                  </span>
                  <select
                    value={form.content_type}
                    onChange={(event) => update("content_type", event.target.value)}
                    required
                  >
                    <option value="blog">Blog</option>
                    <option value="page">Standalone Page</option>
                  </select>
                  <small className="admin-muted">
                    Blog is published under /blogs/. Standalone pages publish at the site root (/).
                  </small>
                </label>

                <label className="admin-field">
                  <span>
                    Title <em className="admin-required">*</em>
                  </span>
                  <input
                    className="admin-title-input"
                    value={form.title}
                    onChange={(event) => updateTitle(event.target.value)}
                    placeholder="e.g. Understanding Targeted Therapy in Modern Oncology"
                    required
                  />
                </label>

                <div className="admin-field">
                  <span>Slug</span>
                  <div className="admin-slug-row">
                    <input
                      value={form.slug}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          slug: slugify(event.target.value),
                        }))
                      }
                      placeholder={slugify(form.title) || "auto-generated-from-title"}
                    />
                    <button
                      type="button"
                      className={`admin-slug-lock ${slugLocked ? "is-locked" : ""}`}
                      onClick={toggleSlugLock}
                      aria-pressed={slugLocked}
                    >
                      {slugLocked
                        ? "🔒 Locked (Click to Sync with Title)"
                        : "🔗 Auto-syncing with Title"}
                    </button>
                  </div>
                  <small className="admin-slug-preview">
                    Live URL: <code>{slugPreview}</code>
                  </small>
                </div>

                <label className="admin-field">
                  <span>Excerpt</span>
                  <textarea
                    rows="2"
                    value={form.excerpt}
                    onChange={(event) => update("excerpt", event.target.value)}
                    placeholder="A short summary shown on cards and in search results."
                  />
                </label>

                <div className="admin-field">
                  <span>Content</span>
                  <div className={`admin-editor ${cleaning ? "is-cleaning" : ""}`}>
                    <div className="admin-editor__toolbar" role="toolbar" aria-label="Formatting">
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")} title="Bold">
                        <strong>B</strong>
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")} title="Italic">
                        <em>I</em>
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")} title="Underline">
                        <u>U</u>
                      </button>
                      <span className="admin-editor__divider" aria-hidden="true" />
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "H2")} title="Heading 2">
                        H2
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "H3")} title="Heading 3">
                        H3
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "P")} title="Paragraph">
                        ¶
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertUnorderedList")} title="Bullet list">
                        • List
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertOrderedList")} title="Numbered list">
                        1. List
                      </button>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "BLOCKQUOTE")} title="Quote">
                        ❝
                      </button>
                      <span className="admin-editor__divider" aria-hidden="true" />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => exec("removeFormat")}
                        title="Clear formatting (keeps the text)"
                      >
                        Clear
                      </button>
                    </div>
                    <div
                      ref={contentRef}
                      className="admin-editor__surface"
                      contentEditable
                      suppressContentEditableWarning
                      role="textbox"
                      aria-multiline="true"
                      aria-label="Article content"
                      onInput={syncContent}
                      onPaste={handlePaste}
                    />
                    {cleaning && (
                      <div className="admin-editor__notice" role="status">
                        Cleaning pasted formatting &amp; images…
                      </div>
                    )}
                  </div>
                  <small className="admin-muted">
                    {contentCount} characters of body text · paste is cleaned automatically and
                    scripts, unsafe links and embeds are removed.
                  </small>
                </div>

                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={form.is_published}
                    onChange={(event) => update("is_published", event.target.checked)}
                  />
                  <span>Published (visible on the website)</span>
                </label>
              </div>

              {/* ---------------- Tab 2: Featured Media ---------------- */}
              <div className="admin-tab-panel" hidden={activeTab !== 1}>
                <div className="admin-media-card">
                  <div className="admin-media-preview">
                    {previewUrl || form.image ? (
                      <img src={previewUrl || mediaUrl(form.image)} alt={form.image_alt || "Featured media"} />
                    ) : (
                      <span className="admin-media-preview__empty">No image</span>
                    )}
                  </div>
                  <div>
                    <strong>{previewUrl || form.image ? "Featured image selected" : "Add a featured image"}</strong>
                    <p className="admin-muted">
                      Shown on cards and at the top of the article. 52×36 preview; the full image
                      keeps its aspect ratio with cover cropping.
                    </p>
                    {(previewUrl || form.image) && (
                      <button className="admin-link-button" type="button" onClick={clearImage}>
                        Remove image
                      </button>
                    )}
                  </div>
                </div>

                <label className="admin-field">
                  <span>Upload New Image File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFile}
                  />
                </label>

                <label className="admin-field">
                  <span>Or Direct Image URL / Path</span>
                  <input
                    value={form.image}
                    onChange={(event) => {
                      setFile(null);
                      update("image", event.target.value);
                    }}
                    placeholder="/uploads/image.webp or https://…"
                  />
                  <small className="admin-muted">
                    The chosen file is uploaded when you save; cancelled edits never leave files behind.
                  </small>
                </label>

                <label className="admin-field">
                  <span>Image Alt Text (Accessibility &amp; Image SEO)</span>
                  <input
                    value={form.image_alt}
                    onChange={(event) => update("image_alt", event.target.value)}
                    placeholder="Describe the image for accessibility and search engines."
                  />
                </label>
              </div>

              {/* ---------------- Tab 3: SEO Settings ---------------- */}
              <div className="admin-tab-panel" hidden={activeTab !== 2}>
                <div className="admin-seo-preview">
                  <span className="admin-seo-preview__label">Search preview</span>
                  <div className="admin-seo-preview__url">
                    <span>{window.location.host}</span>
                    {snippetPath}
                  </div>
                  <div className="admin-seo-preview__title">{snippetTitle}</div>
                  <div className="admin-seo-preview__desc">
                    {snippetDescription || "Add an excerpt or meta description to control this text."}
                  </div>
                </div>

                <div className="admin-field">
                  <span>Meta Title</span>
                  <input
                    className={form.meta_title.length > META_TITLE_LIMIT ? "is-over-limit" : ""}
                    value={form.meta_title}
                    onChange={(event) => update("meta_title", event.target.value)}
                    placeholder={form.title || "Page title for search engines"}
                  />
                  <div className="admin-field__meta">
                    <small className="admin-muted">
                      Optimal length for search engines is 50–60 characters.
                    </small>
                    <Counter value={form.meta_title} limit={META_TITLE_LIMIT} />
                  </div>
                </div>

                <label className="admin-field">
                  <span>Meta Description</span>
                  <textarea
                    rows="3"
                    className={form.meta_description.length > META_DESCRIPTION_LIMIT ? "is-over-limit" : ""}
                    value={form.meta_description}
                    onChange={(event) => update("meta_description", event.target.value)}
                    placeholder={form.excerpt || "Describe this page for search results."}
                  />
                  <div className="admin-field__meta">
                    <small className="admin-muted">Search engines may truncate longer descriptions.</small>
                    <Counter value={form.meta_description} limit={META_DESCRIPTION_LIMIT} />
                  </div>
                </label>

                <label className="admin-field">
                  <span>Meta Keywords</span>
                  <input
                    value={form.meta_keywords}
                    onChange={(event) => update("meta_keywords", event.target.value)}
                    placeholder="hearing test, speech therapy, hearing aids"
                  />
                  <small className="admin-muted">
                    Separate relevant medical and subject keywords with commas.
                  </small>
                </label>

                <div className="admin-field">
                  <span>Canonical URL</span>
                  <input
                    type="url"
                    className={form.canonical_url.length > CANONICAL_LIMIT ? "is-over-limit" : ""}
                    value={form.canonical_url}
                    onChange={(event) => update("canonical_url", event.target.value)}
                    placeholder="Enter a preferred canonical URL or leave empty for the default."
                  />
                  <div className="admin-field__meta">
                    <small className="admin-muted">
                      Preferred URL to index. Leave empty to use this content&apos;s main public URL.
                      {!form.canonical_url && <> Self-referencing default: {selfCanonical}</>}
                    </small>
                    <span className="admin-counter admin-counter--plain">
                      {form.canonical_url.length}/{CANONICAL_LIMIT}
                    </span>
                  </div>
                </div>
              </div>

              <div className="admin-drawer__actions">
                <button className="admin-button" type="submit" disabled={saving}>
                  {saving ? "Saving…" : isEdit ? "Save changes" : "Publish"}
                </button>
                <button className="admin-link-button" type="button" onClick={onClose}>
                  Cancel
                </button>
                {form.slug && (
                  <a
                    className="admin-link-button"
                    href={prefix + form.slug}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Preview ↗
                  </a>
                )}
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
