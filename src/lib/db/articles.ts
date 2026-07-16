import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { tags } from "@/lib/revalidate";
import { toDbLocale, type AppLocale } from "@/i18n/config";

const listSelect = {
  id: true,
  publishedAt: true,
  viewCount: true,
  isFeatured: true,
  coverMedia: { select: { url: true, width: true, height: true, alt: true } },
  category: { select: { id: true, translations: true } },
  translations: { select: { locale: true, slug: true, title: true, excerpt: true, readingTime: true } },
} as const;

export type ArticleListItem = Awaited<ReturnType<typeof getLatestArticles>>[number];

function published() {
  return { status: "PUBLISHED" as const, publishedAt: { lte: new Date() } };
}

export const getLatestArticles = unstable_cache(
  async (locale: AppLocale, take = 20, skip = 0) => {
    return prisma.article.findMany({
      where: { ...published(), translations: { some: { locale: toDbLocale(locale) } } },
      orderBy: { publishedAt: "desc" },
      take,
      skip,
      select: listSelect,
    });
  },
  ["articles:latest"],
  { tags: [tags.home], revalidate: 300 }
);

export const getFeaturedArticles = unstable_cache(
  async (locale: AppLocale, take = 3) => {
    return prisma.article.findMany({
      where: { ...published(), isFeatured: true, translations: { some: { locale: toDbLocale(locale) } } },
      orderBy: { publishedAt: "desc" },
      take,
      select: listSelect,
    });
  },
  ["articles:featured"],
  { tags: [tags.home], revalidate: 300 }
);

/** Trending = tổng lượt xem 7 ngày gần nhất, không phải tổng mọi thời đại. */
export const getTrendingArticles = unstable_cache(
  async (locale: AppLocale, take = 5) => {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const rows = await prisma.articleView.groupBy({
      by: ["articleId"],
      where: { day: { gte: since } },
      _sum: { count: true },
      orderBy: { _sum: { count: "desc" } },
      take: take * 2,
    });
    if (rows.length === 0) return [];

    const articles = await prisma.article.findMany({
      where: {
        id: { in: rows.map((r) => r.articleId) },
        ...published(),
        translations: { some: { locale: toDbLocale(locale) } },
      },
      select: listSelect,
    });

    const rank = new Map(rows.map((r, i) => [r.articleId, i]));
    return articles.sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99)).slice(0, take);
  },
  ["articles:trending"],
  { tags: [tags.trending], revalidate: 600 }
);

export const getMostReadArticles = unstable_cache(
  async (locale: AppLocale, take = 5) => {
    return prisma.article.findMany({
      where: { ...published(), translations: { some: { locale: toDbLocale(locale) } } },
      orderBy: { viewCount: "desc" },
      take,
      select: listSelect,
    });
  },
  ["articles:most-read"],
  { tags: [tags.home], revalidate: 1800 }
);

export async function getArticleBySlug(locale: AppLocale, slug: string) {
  return prisma.article.findFirst({
    where: { ...published(), translations: { some: { locale: toDbLocale(locale), slug } } },
    select: {
      id: true,
      publishedAt: true,
      updatedAt: true,
      viewCount: true,
      sourceUrl: true,
      coverMedia: { select: { url: true, width: true, height: true, alt: true } },
      author: { select: { name: true, avatarUrl: true } },
      category: { select: { id: true, translations: true } },
      translations: true,
      tags: { select: { tag: { select: { id: true, translations: true } } } },
      projects: {
        select: {
          project: {
            select: {
              id: true,
              websiteUrl: true,
              logo: { select: { url: true } },
              translations: { select: { locale: true, slug: true, name: true, tagline: true } },
            },
          },
        },
      },
    },
  });
}

export async function getRelatedArticles(locale: AppLocale, articleId: string, categoryId: string, take = 4) {
  const tagged = await prisma.article.findMany({
    where: {
      ...published(),
      id: { not: articleId },
      translations: { some: { locale: toDbLocale(locale) } },
      tags: { some: { tag: { articles: { some: { articleId } } } } },
    },
    orderBy: { publishedAt: "desc" },
    take,
    select: listSelect,
  });
  if (tagged.length >= take) return tagged;

  const filler = await prisma.article.findMany({
    where: {
      ...published(),
      categoryId,
      id: { notIn: [articleId, ...tagged.map((a) => a.id)] },
      translations: { some: { locale: toDbLocale(locale) } },
    },
    orderBy: { publishedAt: "desc" },
    take: take - tagged.length,
    select: listSelect,
  });
  return [...tagged, ...filler];
}

export const getArticlesByCategory = unstable_cache(
  async (locale: AppLocale, categorySlug: string, take = 20, skip = 0) => {
    return prisma.article.findMany({
      where: {
        ...published(),
        category: { translations: { some: { locale: toDbLocale(locale), slug: categorySlug } } },
        translations: { some: { locale: toDbLocale(locale) } },
      },
      orderBy: { publishedAt: "desc" },
      take,
      skip,
      select: listSelect,
    });
  },
  ["articles:by-category"],
  { tags: [tags.categories], revalidate: 300 }
);

export const getArticlesByTag = unstable_cache(
  async (locale: AppLocale, tagSlug: string, take = 20, skip = 0) => {
    return prisma.article.findMany({
      where: {
        ...published(),
        tags: { some: { tag: { translations: { some: { locale: toDbLocale(locale), slug: tagSlug } } } } },
        translations: { some: { locale: toDbLocale(locale) } },
      },
      orderBy: { publishedAt: "desc" },
      take,
      skip,
      select: listSelect,
    });
  },
  ["articles:by-tag"],
  { tags: [tags.tags], revalidate: 300 }
);

/** Dùng cho sitemap và generateStaticParams — chỉ lấy trường tối thiểu. */
export async function getAllPublishedSlugs(locale: AppLocale, take = 1000) {
  return prisma.articleTranslation.findMany({
    where: { locale: toDbLocale(locale), article: published() },
    orderBy: { article: { publishedAt: "desc" } },
    take,
    select: { slug: true, article: { select: { updatedAt: true } } },
  });
}
