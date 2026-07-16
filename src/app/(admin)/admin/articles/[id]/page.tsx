import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/shell";
import { ArticleForm, type ArticleFormData } from "@/components/admin/article-form";
import { getArticleForEdit } from "@/lib/db/admin-articles";
import { getFormOptions } from "@/lib/db/admin-options";

export const dynamic = "force-dynamic";

/** Chuyển Date sang chuỗi cho input datetime-local (theo giờ máy người dùng). */
function toLocalInput(date: Date | null) {
  if (!date) return null;
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default async function EditArticle({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { id } = await params;
  const [article, options] = await Promise.all([getArticleForEdit(id), getFormOptions()]);
  if (!article) notFound();

  const initial: ArticleFormData = {
    id: article.id,
    categoryId: article.categoryId,
    coverMediaId: article.coverMediaId,
    coverUrl: article.coverMedia?.url ?? null,
    status: article.status,
    isFeatured: article.isFeatured,
    scheduledAt: toLocalInput(article.scheduledAt),
    sourceUrl: article.sourceUrl ?? "",
    tagIds: article.tags.map((t) => t.tagId),
    projectIds: article.projects.map((p) => p.projectId),
    translations: article.translations.map((t) => ({
      locale: t.locale,
      slug: t.slug,
      title: t.title,
      excerpt: t.excerpt,
      contentJson: t.contentJson,
      contentHtml: t.contentHtml,
      seoTitle: t.seoTitle ?? "",
      seoDescription: t.seoDescription ?? "",
    })),
  };

  return (
    <AdminShell title="Sửa bài viết">
      <ArticleForm initial={initial} categories={options.categories} tags={options.tags} projects={options.projects} />
    </AdminShell>
  );
}
