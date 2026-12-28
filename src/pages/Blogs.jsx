import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api, { apiError, mediaUrl, toArray } from "../api";
import { useSite } from "../context/SiteContext.jsx";
import { formatPostDate } from "../content.js";
import usePageMeta from "../usePageMeta.js";

const FALLBACK_IMAGE = "/media/blog/when-should-you-book-a-hearing-test.webp";

export default function Blogs() {
  const { openConsultation } = useSite();
  usePageMeta(
    "Blog",
    "Practical hearing, speech and clinic guidance from the team at Hear Connect Speech & Hearing Clinic, Greater Noida West."
  );

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .get("/posts?type=blog")
      .then(({ data }) => {
        if (!cancelled) setPosts(toArray(data));
      })
      .catch((requestError) => {
        if (!cancelled) setError(apiError(requestError, "Could not load the blog."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero__inner">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Blog</span>
          </div>
          <span className="eyebrow">Blog</span>
          <h1>Clear answers about hearing, speech and clinic care.</h1>
          <p>
            Short, practical articles from our audiologists and speech-language pathologists — what
            to watch for, what an appointment involves, and how to get the most from a hearing aid.
          </p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="wrap">
          {loading && <p className="notice">Loading articles…</p>}
          {error && <p className="notice notice--error">{error}</p>}

          {!loading && !error && posts.length === 0 && (
            <div className="content-empty">
              <p>Articles are being written. Check back soon, or book a clinic visit in the meantime.</p>
              <button
                className="button button--ghost"
                type="button"
                onClick={() => openConsultation()}
              >
                Book a visit <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          )}

          {!loading && !error && posts.length > 0 && (
            <div className="content-grid">
              {posts.map((post) => (
                <Link
                  className="content-card content-card--post"
                  key={post.id}
                  to={`/blogs/${post.slug}`}
                >
                  <div className="content-card__media">
                    <img
                      src={mediaUrl(post.image) || FALLBACK_IMAGE}
                      alt={post.image_alt || post.title}
                      loading="lazy"
                      width={1400}
                      height={1050}
                    />
                    <span className="content-card__badge">
                      {formatPostDate(post.created_at) || "Article"}
                    </span>
                  </div>
                  <div className="content-card__body">
                    <h2 className="content-card__title">{post.title}</h2>
                    <p className="content-card__text">{post.excerpt}</p>
                    <div className="content-card__foot">
                      <span className="content-card__meta">Hear Connect clinic</span>
                      <span className="content-card__more">
                        Read article <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
