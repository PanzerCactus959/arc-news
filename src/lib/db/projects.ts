import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { tags } from "@/lib/revalidate";
import { toDbLocale, type AppLocale } from "@/i18n/config";

export const getProjects = unstable_cache(
  async (locale: AppLocale) => {
    return prisma.project.findMany({
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      select: {
        id: true,
        websiteUrl: true,
        isFeatured: true,
        lastVerifiedAt: true,
        logo: { select: { url: true } },
        category: {
          select: {
            id: true,
            translations: { where: { locale: toDbLocale(locale) }, select: { name: true, slug: true } },
            parent: {
              select: { translations: { where: { locale: toDbLocale(locale) }, select: { name: true } } },
            },
          },
        },
        translations: { where: { locale: toDbLocale(locale) }, select: { slug: true, name: true, tagline: true } },
        _count: { select: { articles: true } },
      },
    });
  },
  ["projects:list"],
  { tags: [tags.projects], revalidate: 3600 }
);

export const getProjectBySlug = unstable_cache(
  async (locale: AppLocale, slug: string) => {
    return prisma.project.findFirst({
      where: { translations: { some: { locale: toDbLocale(locale), slug } } },
      select: {
        id: true,
        websiteUrl: true,
        twitterUrl: true,
        docsUrl: true,
        lastVerifiedAt: true,
        logo: { select: { url: true, width: true, height: true } },
        category: { select: { id: true, translations: true, parent: { select: { translations: true } } } },
        translations: true,
        articles: {
          select: {
            article: {
              select: {
                id: true,
                publishedAt: true,
                status: true,
                translations: {
                  where: { locale: toDbLocale(locale) },
                  select: { slug: true, title: true, excerpt: true, readingTime: true },
                },
              },
            },
          },
          take: 20,
        },
      },
    });
  },
  ["projects:detail"],
  { tags: [tags.projects], revalidate: 3600 }
);

/** Trending projects = được nhắc tới nhiều nhất trong các bài 30 ngày gần đây. */
export const getTrendingProjects = unstable_cache(
  async (locale: AppLocale, take = 6) => {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await prisma.articleProject.groupBy({
      by: ["projectId"],
      where: { article: { status: "PUBLISHED", publishedAt: { gte: since, lte: new Date() } } },
      _count: { articleId: true },
      orderBy: { _count: { articleId: "desc" } },
      take,
    });
    if (rows.length === 0) return [];

    const projects = await prisma.project.findMany({
      where: { id: { in: rows.map((r) => r.projectId) } },
      select: {
        id: true,
        logo: { select: { url: true } },
        translations: { where: { locale: toDbLocale(locale) }, select: { slug: true, name: true, tagline: true } },
      },
    });

    const counts = new Map(rows.map((r) => [r.projectId, r._count.articleId]));
    return projects
      .map((p) => ({ ...p, mentions: counts.get(p.id) ?? 0 }))
      .sort((a, b) => b.mentions - a.mentions);
  },
  ["projects:trending"],
  { tags: [tags.projects], revalidate: 3600 }
);

export async function getAllProjectsFlat() {
  return prisma.project.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, translations: { select: { locale: true, name: true, slug: true } } },
  });
}
