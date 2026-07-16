import { getLatestArticles } from "@/lib/db/articles";
import { isLocale, routes } from "@/i18n/config";
import { absoluteUrl } from "@/lib/utils";

export const revalidate = 3600;

function escapeXml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(_req: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });

  const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "ARC News";
  const articles = await getLatestArticles(locale, 50);
  const dbLocale = locale === "vi" ? "VI" : "EN";

  const items = articles
    .map((a) => {
      const t = a.translations.find((x) => x.locale === dbLocale);
      if (!t) return "";
      const url = absoluteUrl(`/${locale}/${routes.article}/${t.slug}`);
      return `    <item>
      <title>${escapeXml(t.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(t.excerpt)}</description>
      <pubDate>${(a.publishedAt ?? new Date()).toUTCString()}</pubDate>
    </item>`;
    })
    .filter(Boolean)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteName)}${locale === "en" ? "" : " — Tiếng Việt"}</title>
    <link>${absoluteUrl(`/${locale}`)}</link>
    <description>${escapeXml(
      locale === "vi" ? "Tin tức và dữ liệu về hệ sinh thái Arc" : "News and data on the Arc ecosystem"
    )}</description>
    <language>${locale === "vi" ? "vi-VN" : "en-US"}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${absoluteUrl(`/${locale}/rss.xml`)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
