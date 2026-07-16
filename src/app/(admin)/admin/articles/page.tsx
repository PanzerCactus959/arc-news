import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { listArticlesForAdmin } from "@/lib/db/admin-articles";
import { formatLedgerDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const statuses = ["ALL", "DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;
const statusLabel: Record<string, string> = {
  ALL: "Tất cả",
  DRAFT: "Nháp",
  SCHEDULED: "Hẹn giờ",
  PUBLISHED: "Đã đăng",
  ARCHIVED: "Lưu trữ",
};

export default async function AdminArticles({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");

  const { status = "ALL", q, page: pageRaw } = await searchParams;
  const page = Math.max(1, Number(pageRaw ?? 1) || 1);
  const { items, total, perPage } = await listArticlesForAdmin({ status, q, page });

  return (
    <AdminShell
      title="Bài viết"
      action={
        <Link href="/admin/articles/new">
          <Button>Viết bài mới</Button>
        </Link>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="flex border border-rule">
          {statuses.map((s) => (
            <Link
              key={s}
              href={`/admin/articles?status=${s}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={cn(
                "px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors",
                status === s ? "bg-ink text-paper" : "text-slate hover:text-ink"
              )}
            >
              {statusLabel[s]}
            </Link>
          ))}
        </div>

        <form method="get" className="flex border border-rule">
          <input type="hidden" name="status" value={status} />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Lọc theo tiêu đề…"
            className="bg-transparent px-3 py-1.5 text-[13px] focus:outline-none"
          />
          <button type="submit" className="border-l border-rule px-3 font-mono text-[10px] uppercase text-slate hover:text-ink">
            Lọc
          </button>
        </form>

        <p className="ml-auto font-mono text-[11px] text-slate">{total} bài</p>
      </div>

      {items.length === 0 ? (
        <p className="border-t border-rule py-16 text-center text-[14px] text-slate">
          Chưa có bài nào ở bộ lọc này.{" "}
          <Link href="/admin/articles/new" className="text-signal underline underline-offset-4">
            Viết bài đầu tiên
          </Link>
          .
        </p>
      ) : (
        <div>
          {items.map((a) => {
            const vi = a.translations.find((t) => t.locale === "VI");
            const en = a.translations.find((t) => t.locale === "EN");
            return (
              <div key={a.id} className="ledger-row !grid-cols-[90px_1fr_auto] items-center">
                <span
                  className={cn(
                    "font-mono text-[10px] uppercase tracking-wider",
                    a.status === "PUBLISHED" && "text-final",
                    a.status === "SCHEDULED" && "text-signal",
                    a.status === "DRAFT" && "text-slate",
                    a.status === "ARCHIVED" && "text-slate line-through"
                  )}
                >
                  {statusLabel[a.status]}
                </span>

                <div className="min-w-0">
                  <Link href={`/admin/articles/${a.id}`} className="text-[15px] font-medium hover:text-signal">
                    {vi?.title ?? en?.title ?? "(chưa có tiêu đề)"}
                  </Link>
                  <div className="ledger-meta mt-1.5">
                    <span>{a.category.translations[0]?.name ?? "—"}</span>
                    <span>{[vi && "VI", en && "EN"].filter(Boolean).join("+") || "—"}</span>
                    <span>
                      {a.status === "SCHEDULED" && a.scheduledAt
                        ? `hẹn ${formatLedgerDate(a.scheduledAt)}`
                        : a.publishedAt
                          ? formatLedgerDate(a.publishedAt)
                          : `sửa ${formatLedgerDate(a.updatedAt)}`}
                    </span>
                    {a.isFeatured && <span className="text-signal">nổi bật</span>}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-[11px] tabular-nums text-slate">
                    {a.viewCount.toLocaleString("vi")}
                  </span>
                  {a.status === "PUBLISHED" && vi && (
                    <Link
                      href={`/vi/bai-viet/${vi.slug}`}
                      target="_blank"
                      className="font-mono text-[10px] uppercase tracking-wider text-slate hover:text-ink"
                    >
                      Xem ↗
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <nav className="ledger-meta mt-8">
        {page > 1 && (
          <a href={`?status=${status}&page=${page - 1}`} className="hover:text-ink">
            ← Trước
          </a>
        )}
        <span>Trang {page}</span>
        {page * perPage < total && (
          <a href={`?status=${status}&page=${page + 1}`} className="hover:text-ink">
            Sau →
          </a>
        )}
      </nav>
    </AdminShell>
  );
}
