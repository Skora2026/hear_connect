import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import api, { apiError, mediaUrl } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import usePageMeta from "../usePageMeta.js";

export default function BlogDetail() {
  const { slug } = useParams();
  const { openConsultation } = useSite();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  usePageMeta(
    post?.meta_title || post?.title || "Article",
    post?.meta_description || post?.excerpt || undefined,
    post?.image || null,
    { canonical: post?.canonical_url || "", keywords: post?.meta_keywords || "" }
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/posts/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.content_type !== "blog") {
          setError("Article not found.");
          setPost(null);
          return;
        }
        setPost(data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this article."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <p className="notice">Loading article…</p>
        </div>
      </section>
    );
  }

  if (error || !post) {
    return (
      <section className="section">
        <div className="wrap">
          <div className="content-empty">
            <h1>Article not found</h1>
            <p>{error || "This article may have been renamed or removed."}</p>
            <Link className="button button--ghost" to="/blogs">
              <ArrowLeft size={16} aria-hidden="true" /> All articles
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const date = new Date(post.created_at);

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/blogs">Blog</Link>
            <span aria-hidden="true">/</span>
            <span>{post.title}</span>
          </div>
          <span className="eyebrow">Blog</span>
          <h1>{post.title}</h1>
          <div className="detail-hero__meta">
            {!Number.isNaN(date.getTime()) && (
              <span>
                <CalendarDays size={15} aria-hidden="true" />
                {date.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            )}
            <span>Hear Connect clinical team</span>
          </div>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap detail-layout">
          <article>
            <Link className="content-back" to="/blogs">
              <ArrowLeft size={15} aria-hidden="true" /> All articles
            </Link>

            {post.image && (
              <div className="detail-hero__media" style={{ marginBottom: "30px" }}>
                <img src={mediaUrl(post.image)} alt={post.image_alt || post.title} />
              </div>
            )}

            <div
              className="article-content"
              // The API sanitizes this HTML; see server/sanitize.js.
              dangerouslySetInnerHTML={{ __html: post.content || "" }}
            />
          </article>

          <aside className="detail-aside">
            <span className="eyebrow">Need advice?</span>
            <h2>Book a hearing or speech assessment.</h2>
            <p>
              If an article raised a question about your own hearing or your child&apos;s speech, the
              clinic can help you decide the next step.
            </p>
            <div className="detail-aside__actions">
              <button className="button" type="button" onClick={() => openConsultation()}>
                Book an appointment <ArrowRight size={15} aria-hidden="true" />
              </button>
              <Link className="button button--ghost" to="/services">
                Explore services <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
