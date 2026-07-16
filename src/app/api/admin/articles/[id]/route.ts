import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { articleInputSchema } from "@/lib/schemas";
import { deleteArticle, updateArticle } from "@/lib/db/admin-articles";
import { revalidateArticle } from "@/lib/revalidate";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const parsed = articleInputSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", issues: parsed.error.flatten() }, { status: 422 });
  }

  try {
    const article = await updateArticle(id, parsed.data);
    revalidateArticle(article.id, article.categoryId);
    return NextResponse.json({ id: article.id });
  } catch (err) {
    const message = err instanceof Error && err.message.includes("Unique")
      ? "Slug này đã được dùng. Đổi slug rồi lưu lại."
      : "Không lưu được bài viết.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const article = await deleteArticle(id);
  revalidateArticle(article.id, article.categoryId);
  return NextResponse.json({ ok: true });
}
