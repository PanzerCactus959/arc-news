import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { rollupViewCounts } from "@/lib/db/views";
import { tags } from "@/lib/revalidate";

export const dynamic = "force-dynamic";

/** Vercel Cron gọi mỗi giờ. Cộng dồn article_views vào articles.viewCount. */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const updated = await rollupViewCounts();
  revalidateTag(tags.trending);
  revalidateTag(tags.home);

  return NextResponse.json({ updated });
}
