import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { tags } from "@/lib/revalidate";
import { toDbLocale, type AppLocale } from "@/i18n/config";

export const getTimeline = unstable_cache(
  async (locale: AppLocale) => {
    return prisma.timelineEvent.findMany({
      orderBy: { happenedAt: "desc" },
      select: {
        id: true,
        happenedAt: true,
        importance: true,
        translations: { where: { locale: toDbLocale(locale) }, select: { title: true, description: true } },
        project: {
          select: { translations: { where: { locale: toDbLocale(locale) }, select: { name: true, slug: true } } },
        },
        article: {
          select: {
            status: true,
            translations: { where: { locale: toDbLocale(locale) }, select: { slug: true, title: true } },
          },
        },
      },
    });
  },
  ["timeline:list"],
  { tags: [tags.timeline], revalidate: 3600 }
);
