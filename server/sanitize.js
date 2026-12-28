import sanitizeHtml from "sanitize-html";

const OPTIONS = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "strike",
    "ul",
    "ol",
    "li",
    "blockquote",
    "a",
    "img",
    "figure",
    "figcaption",
    "br",
    "hr",
    "code",
    "pre",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "loading"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: {
    img: ["http", "https"],
  },
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    a: (tagName, attribs) => {
      const next = { ...attribs };
      if (next.target === "_blank") {
        next.rel = "noopener noreferrer";
      } else {
        delete next.target;
      }
      return { tagName: "a", attribs: next };
    },
  },
  exclusiveFilter: (frame) => {
    // Drop empty anchors/images that would otherwise leave blank hit areas.
    if (frame.tag === "a" && !frame.text.trim() && !frame.mediaChildren?.length) return true;
    if (frame.tag === "img" && !frame.attribs?.src) return true;
    return false;
  },
};

/** Whitelist-sanitise rich article HTML on the server. */
export function sanitizeArticleHtml(html) {
  return sanitizeHtml(String(html || ""), OPTIONS).trim();
}

/** A generous plain-text version used when HTML processing fails. */
export function articleToPlainText(html) {
  return sanitizeHtml(String(html || ""), { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}
