import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidateTag } from "next/cache";
import { tags } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

/** Vercel Cron gọi mỗi 5 phút. Đăng các bài đã tới giờ hẹn. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const due = await prisma.article.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
    select: { id: true, categoryId: true, scheduledAt: true },
  });

  for (const article of due) {
    await prisma.article.update({
      where: { id: article.id },
      data: { status: "PUBLISHED", publishedAt: article.scheduledAt ?? new Date() },
    });
    revalidateTag(tags.article(article.id));
    revalidateTag(tags.category(article.categoryId));
  }

  if (due.length > 0) {
    revalidateTag(tags.home);
    revalidateTag(tags.categories);
  }

  return NextResponse.json({ published: due.length });
}
