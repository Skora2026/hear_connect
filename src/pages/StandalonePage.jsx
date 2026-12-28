import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import api, { apiError, mediaUrl } from "../api";
import usePageMeta from "../usePageMeta.js";

/** A CMS-managed standalone page served from the site root, e.g. /our-clinical-team. */
export default function StandalonePage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  usePageMeta(
    page?.meta_title || page?.title || "Hear Connect",
    page?.meta_description || page?.excerpt || undefined,
    page?.image || null,
    { canonical: page?.canonical_url || "", keywords: page?.meta_keywords || "" }
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/posts/${encodeURIComponent(slug)}`)
      .then(({ data }) => {
        if (cancelled) return;
        if (data.content_type !== "page") {
          setError("This page does not exist.");
          setPage(null);
          return;
        }
        setPage(data);
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load this page."));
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
          <p className="notice">Loading page…</p>
        </div>
      </section>
    );
  }

  if (error || !page) {
    return (
      <section className="section">
        <div className="wrap">
          <div className="content-empty">
            <h1>Page not found</h1>
            <p>{error || "The page you are looking for may have moved."}</p>
            <Link className="button button--ghost" to="/">
              <ArrowLeft size={16} aria-hidden="true" /> Back home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{page.title}</span>
          </div>
          <span className="eyebrow">Hear Connect</span>
          <h1>{page.title}</h1>
          {page.excerpt && <p>{page.excerpt}</p>}
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap detail-layout">
          <article>
            {page.image && (
              <div className="detail-hero__media" style={{ marginBottom: "30px" }}>
                <img src={mediaUrl(page.image)} alt={page.image_alt || page.title} />
              </div>
            )}
            <div
              className="article-content"
              // Sanitized by the API before it reaches this component.
              dangerouslySetInnerHTML={{ __html: page.content || "" }}
            />
          </article>

          <aside className="detail-aside">
            <span className="eyebrow">Clinic visits</span>
            <h2>Want to speak with the team?</h2>
            <p>
              Book an assessment or ask a question about hearing aids, speech therapy or ear care.
            </p>
            <div className="detail-aside__actions">
              <Link className="button" to="/contact">
                Contact the clinic <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link className="button button--ghost" to="/services">
                Browse services <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
