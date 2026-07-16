import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toDbLocale, type AppLocale } from "@/i18n/config";

export type SearchHit = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  readingTime: number;
  publishedAt: Date;
  rank: number;
};

/**
 * Full-text search bằng Postgres.
 * websearch_to_tsquery hiểu cú pháp người dùng quen thuộc: "arc chain" -usdc OR ...
 * Config phải khớp với cột generated trong prisma/sql/search.sql.
 */
export async function searchArticles(
  locale: AppLocale,
  query: string,
  page = 1,
  perPage = 20
): Promise<{ hits: SearchHit[]; total: number }> {
  const dbLocale = toDbLocale(locale);
  const config = locale === "en" ? "english" : "simple";
  const offset = (page - 1) * perPage;

  const [hits, countRows] = await Promise.all([
    prisma.$queryRaw<SearchHit[]>`
      SELECT
        a."id",
        t."slug",
        t."title",
        t."excerpt",
        t."readingTime",
        a."publishedAt",
        ts_rank(t."searchVector", websearch_to_tsquery(${config}::regconfig, ${query})) AS rank
      FROM "article_translations" t
      JOIN "articles" a ON a."id" = t."articleId"
      WHERE t."locale" = ${dbLocale}::"Locale"
        AND a."status" = 'PUBLISHED'
        AND a."publishedAt" <= now()
        AND t."searchVector" @@ websearch_to_tsquery(${config}::regconfig, ${query})
      ORDER BY rank DESC, a."publishedAt" DESC
      LIMIT ${perPage} OFFSET ${offset}
    `,
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT count(*)::bigint AS count
      FROM "article_translations" t
      JOIN "articles" a ON a."id" = t."articleId"
      WHERE t."locale" = ${dbLocale}::"Locale"
        AND a."status" = 'PUBLISHED'
        AND a."publishedAt" <= now()
        AND t."searchVector" @@ websearch_to_tsquery(${config}::regconfig, ${query})
    `,
  ]);

  return { hits, total: Number(countRows[0]?.count ?? 0) };
}

export { Prisma };
