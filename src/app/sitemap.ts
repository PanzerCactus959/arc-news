import type { MetadataRoute } from "next";
import { getAllPublishedSlugs } from "@/lib/db/articles";
import { getProjects } from "@/lib/db/projects";
import { getAllCategoriesFlat } from "@/lib/db/taxonomy";
import { locales, routes } from "@/i18n/config";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    entries.push({
      url: absoluteUrl(`/${locale}`),
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    });
    entries.push({
      url: absoluteUrl(`/${locale}/${routes.projects}`),
      changeFrequency: "weekly",
      priority: 0.8,
    });
    entries.push({
      url: absoluteUrl(`/${locale}/${routes.timeline}`),
      changeFrequency: "weekly",
      priority: 0.6,
    });

    const articles = await getAllPublishedSlugs(locale, 5000);
    for (const a of articles) {
      entries.push({
        url: absoluteUrl(`/${locale}/${routes.article}/${a.slug}`),
        lastModified: a.article.updatedAt,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }

    const projects = await getProjects(locale);
    for (const p of projects) {
      const t = p.translations[0];
      if (!t) continue;
      entries.push({
        url: absoluteUrl(`/${locale}/${routes.projects}/${t.slug}`),
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  }

  const categories = await getAllCategoriesFlat();
  for (const c of categories) {
    for (const t of c.translations) {
      entries.push({
        url: absoluteUrl(`/${t.locale === "VI" ? "vi" : "en"}/${routes.category}/${t.slug}`),
        changeFrequency: "daily",
        priority: 0.6,
      });
    }
  }

  return entries;
}
