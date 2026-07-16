import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { tags } from "@/lib/revalidate";
import { toDbLocale, type AppLocale } from "@/i18n/config";

export const getCategoryTree = unstable_cache(
  async (locale: AppLocale) => {
    const roots = await prisma.category.findMany({
      where: { parentId: null },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        translations: { where: { locale: toDbLocale(locale) }, select: { name: true, slug: true } },
        children: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            translations: { where: { locale: toDbLocale(locale) }, select: { name: true, slug: true } },
            _count: { select: { articles: true } },
          },
        },
        _count: { select: { articles: true } },
      },
    });
    return roots;
  },
  ["taxonomy:tree"],
  { tags: [tags.categories], revalidate: 3600 }
);

export const getCategoryBySlug = unstable_cache(
  async (locale: AppLocale, slug: string) => {
    return prisma.category.findFirst({
      where: { translations: { some: { locale: toDbLocale(locale), slug } } },
      select: {
        id: true,
        translations: true,
        parent: { select: { id: true, translations: true } },
        _count: { select: { articles: true } },
      },
    });
  },
  ["taxonomy:category"],
  { tags: [tags.categories], revalidate: 3600 }
);

export const getTagBySlug = unstable_cache(
  async (locale: AppLocale, slug: string) => {
    return prisma.tag.findFirst({
      where: { translations: { some: { locale: toDbLocale(locale), slug } } },
      select: { id: true, translations: true, _count: { select: { articles: true } } },
    });
  },
  ["taxonomy:tag"],
  { tags: [tags.tags], revalidate: 3600 }
);

export async function getAllCategoriesFlat() {
  return prisma.category.findMany({
    orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
    select: { id: true, parentId: true, sortOrder: true, translations: true },
  });
}

export async function getAllTagsFlat() {
  return prisma.tag.findMany({ select: { id: true, translations: true } });
}
