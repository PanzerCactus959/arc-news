import { slugify } from "./utils";

export type TocItem = { id: string; text: string; level: 2 | 3 };

/**
 * Đọc heading h2/h3 từ HTML, gắn id vào chính HTML đó và trả về cả hai.
 * Chạy 1 lần lúc lưu bài, không phải mỗi lần render.
 */
export function buildToc(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Set<string>();

  const out = html.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/g,
    (_match, levelStr: string, attrs: string, inner: string) => {
      const level = Number(levelStr) as 2 | 3;
      const text = inner.replace(/<[^>]*>/g, "").trim();
      if (!text) return _match;

      let id = slugify(text) || `muc-${toc.length + 1}`;
      let n = 2;
      while (used.has(id)) id = `${slugify(text)}-${n++}`;
      used.add(id);

      toc.push({ id, text, level });
      const cleanAttrs = attrs.replace(/\sid="[^"]*"/g, "");
      return `<h${level}${cleanAttrs} id="${id}">${inner}</h${level}>`;
    }
  );

  return { html: out, toc };
}
