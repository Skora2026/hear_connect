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
 * Sets the document title, description, canonical URL and the matching Open Graph/Twitter
 * tags for the page that calls it. Kept tiny on purpose: no helmet-style dependency.
 */
export default function usePageMeta(title, description, image) {
  useEffect(() => {
    const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
    const canonical = `${window.location.origin}${window.location.pathname}`;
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

    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", canonical);
  }, [title, description, image]);
}
