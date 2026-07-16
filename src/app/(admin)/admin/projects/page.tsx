import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/shell";
import { ProjectManager } from "@/components/admin/project-manager";
import { prisma } from "@/lib/prisma";
import { getFormOptions } from "@/lib/db/admin-options";

export const dynamic = "force-dynamic";

export default async function AdminProjects() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const [projects, options] = await Promise.all([
    prisma.project.findMany({
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      select: {
        id: true,
        categoryId: true,
        websiteUrl: true,
        twitterUrl: true,
        docsUrl: true,
        isFeatured: true,
        sortOrder: true,
        lastVerifiedAt: true,
        translations: { select: { locale: true, slug: true, name: true, tagline: true } },
      },
    }),
    getFormOptions(),
  ]);

  return (
    <AdminShell title="Dự án">
      <ProjectManager projects={projects} categories={options.categories} />
    </AdminShell>
  );
}
