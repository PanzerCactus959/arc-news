import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Ghi 1 lượt xem vào bảng theo ngày. Không đụng tới articles.viewCount —
 * cột đó do cron rollup cộng dồn, tránh ghi nóng vào hàng bài viết.
 */
export async function recordView(articleId: string) {
  const day = new Date();
  day.setUTCHours(0, 0, 0, 0);

  await prisma.articleView.upsert({
    where: { articleId_day: { articleId, day } },
    create: { articleId, day, count: 1 },
    update: { count: { increment: 1 } },
  });
}

/** Cron: đồng bộ tổng lượt xem vào articles.viewCount. */
export async function rollupViewCounts() {
  const rows = await prisma.articleView.groupBy({
    by: ["articleId"],
    _sum: { count: true },
  });

  await prisma.$transaction(
    rows.map((r) =>
      prisma.article.update({
        where: { id: r.articleId },
        data: { viewCount: r._sum.count ?? 0 },
      })
    )
  );

  return rows.length;
}
