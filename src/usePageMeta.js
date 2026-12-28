import { useEffect } from "react";

const SITE_NAME = "Hear Connect Speech & Hearing Clinic";
const DEFAULT_IMAGE = "/og-hero.jpg";

function setMeta(attribute, name, content) {
  let tag = document.head.querySelector(`meta[${attribute}="${name}"]`);

  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, name);
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

/** Open Graph crawlers need an absolute image URL. */
function absoluteUrl(value) {
  if (!value) return `${window.location.origin}${DEFAULT_IMAGE}`;
  if (/^https?:\/\//i.test(value)) return value;
  return `${window.location.origin}${value.startsWith("/") ? "" : "/"}${value}`;
}

/**
 * Sets the document title, description, canonical URL, optional robots directive and the
 * matching Open Graph/Twitter tags for the page that calls it.
 */
export default function usePageMeta(
  title,
  description,
  image,
  { noindex = false, canonical: canonicalOverride = "", keywords = "" } = {}
) {
  useEffect(() => {
    const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
    const canonical = canonicalOverride || `${window.location.origin}${window.location.pathname}`;
    const imageUrl = absoluteUrl(image);

    document.title = fullTitle;
    setMeta("property", "og:title", fullTitle);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("property", "og:image", imageUrl);
    setMeta("name", "twitter:image", imageUrl);
    setMeta("property", "og:url", canonical);

    if (description) {
      setMeta("name", "description", description);
      setMeta("property", "og:description", description);
      setMeta("name", "twitter:description", description);
    }

    if (keywords) {
      setMeta("name", "keywords", keywords);
    } else {
      document.head.querySelector('meta[name="keywords"]')?.remove();
    }

    const existingRobots = document.head.querySelector('meta[name="robots"]');
    let canonicalLink = document.head.querySelector('link[rel="canonical"]');

    if (noindex) {
      setMeta("name", "robots", "noindex, nofollow");
      if (canonicalLink) canonicalLink.remove();
    } else {
      if (existingRobots) existingRobots.remove();
      if (!canonicalLink) {
        canonicalLink = document.createElement("link");
        canonicalLink.setAttribute("rel", "canonical");
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute("href", canonical);
    }
  }, [title, description, image, noindex, canonicalOverride, keywords]);
}
