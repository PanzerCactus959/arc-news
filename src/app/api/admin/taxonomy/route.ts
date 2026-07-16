import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { taxonomyInputSchema } from "@/lib/schemas";
import { tags } from "@/lib/revalidate";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const parsed = taxonomyInputSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ", issues: parsed.error.flatten() }, { status: 422 });
  }
  const input = parsed.data;

  try {
    if (input.kind === "category") {
      const translations = input.translations.map((t) => ({
        locale: t.locale,
        name: t.name,
        slug: t.slug,
        description: t.description || null,
      }));

      if (input.id) {
        await prisma.$transaction([
          prisma.categoryTranslation.deleteMany({ where: { categoryId: input.id } }),
          prisma.category.update({
            where: { id: input.id },
            data: { parentId: input.parentId ?? null, sortOrder: input.sortOrder, translations: { create: translations } },
          }),
        ]);
      } else {
        await prisma.category.create({
          data: { parentId: input.parentId ?? null, sortOrder: input.sortOrder, translations: { create: translations } },
        });
      }
      revalidateTag(tags.categories);
    } else {
      const translations = input.translations.map((t) => ({ locale: t.locale, name: t.name, slug: t.slug }));

      if (input.id) {
        await prisma.$transaction([
          prisma.tagTranslation.deleteMany({ where: { tagId: input.id } }),
          prisma.tag.update({ where: { id: input.id }, data: { translations: { create: translations } } }),
        ]);
      } else {
        await prisma.tag.create({ data: { translations: { create: translations } } });
      }
      revalidateTag(tags.tags);
    }

    revalidateTag(tags.home);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error && err.message.includes("Unique")
      ? "Slug đã tồn tại trong cùng ngôn ngữ."
      : "Không lưu được.";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Unauthorized", { status: 401 });

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind");
  const id = searchParams.get("id");
  if (!id || (kind !== "category" && kind !== "tag")) {
    return NextResponse.json({ error: "Thiếu tham số" }, { status: 400 });
  }

  try {
    if (kind === "category") {
      await prisma.category.delete({ where: { id } });
      revalidateTag(tags.categories);
    } else {
      await prisma.tag.delete({ where: { id } });
      revalidateTag(tags.tags);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Không xoá được — mục này còn bài viết hoặc dự án đang dùng." },
      { status: 409 }
    );
  }
}
