import "server-only";
import { prisma } from "@/lib/prisma";
import { sanitizeHtml } from "@/lib/sanitize";
import { readingTime } from "@/lib/reading-time";
import type { ArticleInput } from "@/lib/schemas";
import type { Prisma } from "@prisma/client";

function prepareTranslations(input: ArticleInput) {
  return input.translations.map((t) => {
    const clean = sanitizeHtml(t.contentHtml);
    return {
      locale: t.locale,
      slug: t.slug,
      title: t.title,
      excerpt: t.excerpt,
      contentJson: (t.contentJson ?? {}) as Prisma.InputJsonValue,
      contentHtml: clean,
      readingTime: readingTime(clean, t.locale === "VI" ? "vi" : "en"),
      seoTitle: t.seoTitle || null,
      seoDescription: t.seoDescription || null,
    };
  });
}

function resolvePublishedAt(input: ArticleInput, current?: Date | null) {
  if (input.status !== "PUBLISHED") return current ?? null;
  return current ?? new Date();
}

export async function createArticle(authorId: string, input: ArticleInput) {
  return prisma.article.create({
    data: {
      authorId,
      categoryId: input.categoryId,
      coverMediaId: input.coverMediaId ?? null,
      status: input.status,
      isFeatured: input.isFeatured,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      publishedAt: resolvePublishedAt(input),
      sourceUrl: input.sourceUrl || null,
      translations: { create: prepareTranslations(input) },
      tags: { create: input.tagIds.map((tagId) => ({ tagId })) },
      projects: { create: input.projectIds.map((projectId) => ({ projectId })) },
    },
    select: { id: true, categoryId: true },
  });
}

export async function updateArticle(id: string, input: ArticleInput) {
  const current = await prisma.article.findUnique({
    where: { id },
    select: { publishedAt: true, categoryId: true },
  });
  if (!current) throw new Error("Không tìm thấy bài viết");

  // Xoá rồi tạo lại quan hệ trong một transaction — đơn giản và không để lại rác.
  return prisma.$transaction(async (tx) => {
    await tx.articleTranslation.deleteMany({ where: { articleId: id } });
    await tx.articleTag.deleteMany({ where: { articleId: id } });
    await tx.articleProject.deleteMany({ where: { articleId: id } });

    return tx.article.update({
      where: { id },
      data: {
        categoryId: input.categoryId,
        coverMediaId: input.coverMediaId ?? null,
        status: input.status,
        isFeatured: input.isFeatured,
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
        publishedAt: resolvePublishedAt(input, current.publishedAt),
        sourceUrl: input.sourceUrl || null,
        translations: { create: prepareTranslations(input) },
        tags: { create: input.tagIds.map((tagId) => ({ tagId })) },
        projects: { create: input.projectIds.map((projectId) => ({ projectId })) },
      },
      select: { id: true, categoryId: true },
    });
  });
}

export async function deleteArticle(id: string) {
  return prisma.article.delete({ where: { id }, select: { id: true, categoryId: true } });
}

export async function listArticlesForAdmin(opts: { status?: string; q?: string; page?: number } = {}) {
  const page = Math.max(1, opts.page ?? 1);
  const perPage = 25;

  const where = {
    ...(opts.status && opts.status !== "ALL" ? { status: opts.status as never } : {}),
    ...(opts.q
      ? { translations: { some: { title: { contains: opts.q, mode: "insensitive" as const } } } }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        status: true,
        isFeatured: true,
        publishedAt: true,
        scheduledAt: true,
        updatedAt: true,
        viewCount: true,
        category: { select: { translations: { where: { locale: "VI" }, select: { name: true } } } },
        translations: { select: { locale: true, title: true, slug: true } },
      },
    }),
    prisma.article.count({ where }),
  ]);

  return { items, total, page, perPage };
}

export async function getArticleForEdit(id: string) {
  return prisma.article.findUnique({
    where: { id },
    select: {
      id: true,
      categoryId: true,
      coverMediaId: true,
      coverMedia: { select: { url: true } },
      status: true,
      isFeatured: true,
      scheduledAt: true,
      sourceUrl: true,
      translations: true,
      tags: { select: { tagId: true } },
      projects: { select: { projectId: true } },
    },
  });
}

export async function getAdminStats() {
  const [total, published, drafts, scheduled, views] = await Promise.all([
    prisma.article.count(),
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.article.count({ where: { status: "DRAFT" } }),
    prisma.article.count({ where: { status: "SCHEDULED" } }),
    prisma.article.aggregate({ _sum: { viewCount: true } }),
  ]);
  return { total, published, drafts, scheduled, views: views._sum.viewCount ?? 0 };
}
