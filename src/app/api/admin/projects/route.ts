import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { projectInputSchema } from "@/lib/schemas";
import { sanitizeHtml } from "@/lib/sanitize";
import { tags } from "@/lib/revalidate";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const parsed = projectInputSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", issues: parsed.error.flatten() }, { status: 422 });
  }
  const input = parsed.data;

  const translations = input.translations.map((t) => ({
    locale: t.locale,
    slug: t.slug,
    name: t.name,
    tagline: t.tagline,
    contentHtml: sanitizeHtml(t.contentHtml ?? ""),
  }));

  const data = {
    categoryId: input.categoryId,
    logoMediaId: input.logoMediaId ?? null,
    websiteUrl: input.websiteUrl || null,
    twitterUrl: input.twitterUrl || null,
    docsUrl: input.docsUrl || null,
    isFeatured: input.isFeatured,
    sortOrder: input.sortOrder,
    lastVerifiedAt: new Date(),
  };

  try {
    if (input.id) {
      await prisma.$transaction([
        prisma.projectTranslation.deleteMany({ where: { projectId: input.id } }),
        prisma.project.update({ where: { id: input.id }, data: { ...data, translations: { create: translations } } }),
      ]);
    } else {
      await prisma.project.create({ data: { ...data, translations: { create: translations } } });
    }
    revalidateTag(tags.projects);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error && err.message.includes("Unique")
      ? "Slug dự án đã tồn tại."
      : "Không lưu được dự án.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu id" }, { status: 400 });

  await prisma.project.delete({ where: { id } });
  revalidateTag(tags.projects);
  return NextResponse.json({ ok: true });
}
