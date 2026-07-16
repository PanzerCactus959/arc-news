import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/shell";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";
import { getAllCategoriesFlat, getAllTagsFlat } from "@/lib/db/taxonomy";

export const dynamic = "force-dynamic";

export default async function TaxonomyPage() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const [categories, tags] = await Promise.all([getAllCategoriesFlat(), getAllTagsFlat()]);

  // Sắp xếp cha trước, con ngay sau — để cây đọc được trong danh sách phẳng.
  const roots = categories.filter((c) => !c.parentId);
  const ordered = roots.flatMap((root) => [root, ...categories.filter((c) => c.parentId === root.id)]);

  return (
    <AdminShell title="Danh mục & thẻ">
      <TaxonomyManager categories={ordered} tags={tags} />
    </AdminShell>
  );
}
