import DOMPurify from "isomorphic-dompurify";

/**
 * Sanitize HTML do Tiptap sinh ra. Luôn chạy ở SERVER trước khi ghi DB —
 * không bao giờ tin HTML gửi lên từ trình duyệt.
 */
export function sanitizeHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [
      "p", "br", "strong", "em", "u", "s", "code", "pre",
      "h2", "h3", "h4", "blockquote", "ul", "ol", "li",
      "a", "img", "hr", "figure", "figcaption", "table",
      "thead", "tbody", "tr", "th", "td",
    ],
    ALLOWED_ATTR: ["href", "target", "rel", "src", "alt", "title", "id", "width", "height"],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|#|\/)/i,
    ADD_ATTR: ["target"],
  });
}

/** Bóc thẻ HTML để đếm chữ / sinh excerpt. */
export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
