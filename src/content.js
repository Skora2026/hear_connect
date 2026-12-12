/** Shared helpers for services, blog articles and standalone pages. */

export function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 190);
}

/** Where a post is publicly reachable: /blogs/:slug or the site root. */
export function postHref(post) {
  if (!post?.slug) return "/blogs";
  return post.content_type === "page" ? `/${post.slug}` : `/blogs/${post.slug}`;
}

/** Full canonical address for a post, using a custom canonical when supplied. */
export function postCanonical(post, origin = "") {
  if (post?.canonical_url) return post.canonical_url;
  return `${origin}${postHref(post)}`;
}

export function formatPostDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const ALLOWED_TAGS = new Set([
  "H1", "H2", "H3", "H4", "P", "STRONG", "B", "EM", "I", "U", "S", "STRIKE",
  "UL", "OL", "LI", "BLOCKQUOTE", "A", "IMG", "FIGURE", "FIGCAPTION", "BR", "HR",
  "CODE", "PRE",
]);

const DROP_TAGS = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "INPUT", "TEXTAREA", "SELECT", "BUTTON", "LINK", "META"]);

function safeHref(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
  if (url.startsWith("/") || url.startsWith("#")) return url;
  return "";
}

function safeImageSrc(value) {
  const url = String(value || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (/^\/(?:uploads|media)\//.test(url)) return url;
  return "";
}

/**
 * Browser-side clean-up for pasted or edited rich text. The server sanitizes
 * again before saving, so this only keeps the editor preview trustworthy.
 */
export function sanitizeRichHtml(html) {
  if (typeof window === "undefined" || !window.DOMParser) return String(html || "");
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const body = doc.body;

  const walk = (node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      if (DROP_TAGS.has(child.tagName)) {
        child.remove();
        continue;
      }

      walk(child);

      if (!ALLOWED_TAGS.has(child.tagName)) {
        // Unwrap unknown formatting but keep its text and safe children.
        child.replaceWith(...Array.from(child.childNodes));
        continue;
      }

      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        const allowed =
          (child.tagName === "A" && ["href", "title", "target", "rel"].includes(name)) ||
          (child.tagName === "IMG" && ["src", "alt", "title", "width", "height"].includes(name));
        if (!allowed) {
          child.removeAttribute(attr.name);
          continue;
        }
        if (name === "href" || name === "src") {
          const safe = name === "href" ? safeHref(attr.value) : safeImageSrc(attr.value);
          if (safe) child.setAttribute(name, safe);
          else child.removeAttribute(attr.name);
        }
      }

      if (child.tagName === "IMG" && !child.getAttribute("src")) {
        child.remove();
      }
    }
  };

  walk(body);
  return body.innerHTML;
}

/** Plain-text length of a rich HTML string. */
export function htmlTextLength(html) {
  if (typeof window === "undefined") return String(html || "").replace(/<[^>]+>/g, "").length;
  const doc = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
  return (doc.body.textContent || "").trim().length;
}
