import { stripHtml } from "./sanitize";

/**
 * Tiếng Việt đọc ~200 từ/phút, tiếng Anh ~230.
 * Làm tròn lên, tối thiểu 1 phút.
 */
export function readingTime(html: string, locale: "vi" | "en"): number {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  const wpm = locale === "vi" ? 200 : 230;
  return Math.max(1, Math.ceil(words / wpm));
}

export function makeExcerpt(html: string, max = 180): string {
  const text = stripHtml(html);
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max)).trimEnd() + "…";
}
