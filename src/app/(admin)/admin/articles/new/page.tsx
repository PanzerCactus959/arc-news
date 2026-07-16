import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/shell";
import { ArticleForm, type ArticleFormData } from "@/components/admin/article-form";
import { getFormOptions } from "@/lib/db/admin-options";

export const dynamic = "force-dynamic";

export default async function NewArticle() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { categories, tags, projects } = await getFormOptions();

  const initial: ArticleFormData = {
    categoryId: categories[0]?.id ?? "",
    coverMediaId: null,
    coverUrl: null,
    status: "DRAFT",
    isFeatured: false,
    scheduledAt: null,
    sourceUrl: "",
    tagIds: [],
    projectIds: [],
    translations: [],
  };

  return (
    <AdminShell title="Bài viết mới">
      <ArticleForm initial={initial} categories={categories} tags={tags} projects={projects} />
    </AdminShell>
  );
}
