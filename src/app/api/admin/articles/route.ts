import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { articleInputSchema } from "@/lib/schemas";
import { createArticle } from "@/lib/db/admin-articles";
import { revalidateArticle } from "@/lib/revalidate";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const parsed = articleInputSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", issues: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const article = await createArticle(session.user.id, parsed.data);
    revalidateArticle(article.id, article.categoryId);
    return NextResponse.json({ id: article.id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error && err.message.includes("Unique")
      ? "Slug này đã được dùng. Đổi slug rồi lưu lại."
      : "Không lưu được bài viết.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
