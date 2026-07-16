import type { Metadata } from "next";
import { absoluteUrl } from "./utils";
import { locales, type AppLocale } from "@/i18n/config";

const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? "ARC News";

type SeoInput = {
  title: string;
  description: string;
  locale: AppLocale;
  path: string;
  /** Bản dịch của cùng trang này ở các locale khác — dùng cho hreflang. */
  alternates?: Partial<Record<AppLocale, string>>;
  image?: string | null;
  publishedTime?: string;
  modifiedTime?: string;
  type?: "website" | "article";
};

export function buildMetadata({
  title,
  description,
  locale,
  path,
  alternates,
  image,
  publishedTime,
  modifiedTime,
  type = "website",
}: SeoInput): Metadata {
  const url = absoluteUrl(`/${locale}${path}`);
  const languages: Record<string, string> = {};
  for (const l of locales) {
    const p = alternates?.[l];
    if (p !== undefined) languages[l === "vi" ? "vi-VN" : "en-US"] = absoluteUrl(`/${l}${p}`);
  }
  languages["x-default"] = absoluteUrl(`/vi${alternates?.vi ?? path}`);

  const ogImage = image ?? absoluteUrl("/og-default.png");

  return {
    title,
    description,
    metadataBase: new URL(absoluteUrl()),
    alternates: { canonical: url, languages },
    openGraph: {
      title,
      description,
      url,
      siteName,
      locale: locale === "vi" ? "vi_VN" : "en_US",
      type,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  };
}

export function articleJsonLd(input: {
  title: string;
  description: string;
  url: string;
  image?: string | null;
  authorName: string;
  publishedTime: string;
  modifiedTime: string;
  locale: AppLocale;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: input.title,
    description: input.description,
    image: input.image ? [input.image] : undefined,
    datePublished: input.publishedTime,
    dateModified: input.modifiedTime,
    inLanguage: input.locale === "vi" ? "vi-VN" : "en-US",
    author: { "@type": "Person", name: input.authorName },
    publisher: { "@type": "Organization", name: siteName, url: absoluteUrl() },
    mainEntityOfPage: { "@type": "WebPage", "@id": input.url },
  };
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteName,
    url: absoluteUrl(),
    description:
      "Independent news and directory covering the Arc network — Circle's stablecoin-native Layer-1 — and its ecosystem.",
  };
}
