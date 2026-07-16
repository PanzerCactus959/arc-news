import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/shell";
import { getAdminStats, listArticlesForAdmin } from "@/lib/db/admin-articles";
import { Button } from "@/components/ui/button";
import { formatLedgerDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const [stats, recent] = await Promise.all([getAdminStats(), listArticlesForAdmin({ page: 1 })]);

  const cards = [
    { label: "Tổng bài", value: stats.total },
    { label: "Đã đăng", value: stats.published },
    { label: "Bản nháp", value: stats.drafts },
    { label: "Hẹn giờ", value: stats.scheduled },
    { label: "Lượt xem", value: stats.views.toLocaleString("vi") },
  ];

  return (
    <AdminShell
      title="Tổng quan"
      action={
        <Link href="/admin/articles/new">
          <Button>Viết bài mới</Button>
        </Link>
      }
    >
      <div className="grid gap-px border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="bg-paper p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate">{c.label}</p>
            <p className="mt-2 text-[26px] font-medium tabular-nums tracking-tight">{c.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mb-1 mt-12 font-mono text-[11px] uppercase tracking-[0.12em]">Sửa gần đây</h2>
      <div>
        {recent.items.slice(0, 8).map((a) => {
          const vi = a.translations.find((t) => t.locale === "VI");
          const en = a.translations.find((t) => t.locale === "EN");
          return (
            <div key={a.id} className="ledger-row !grid-cols-[1fr_auto] items-center">
              <div>
                <Link href={`/admin/articles/${a.id}`} className="text-[15px] font-medium hover:text-signal">
                  {vi?.title ?? en?.title ?? "(chưa có tiêu đề)"}
                </Link>
                <div className="ledger-meta mt-1.5">
                  <span>{a.status}</span>
                  <span>{formatLedgerDate(a.updatedAt)}</span>
                  <span>{[vi && "VI", en && "EN"].filter(Boolean).join("+")}</span>
                </div>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-slate">{a.viewCount.toLocaleString("vi")}</span>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
