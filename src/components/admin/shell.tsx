import Link from "next/link";
import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";

const nav = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/articles", label: "Bài viết" },
  { href: "/admin/taxonomy", label: "Danh mục & thẻ" },
  { href: "/admin/projects", label: "Dự án" },
];

export function AdminShell({ children, title, action }: { children: React.ReactNode; title: string; action?: React.ReactNode }) {
  async function logout() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
          <Link href="/admin" className="font-mono text-[13px] tracking-[0.14em] text-ink">
            ARC<span className="text-signal">/</span>ADMIN
          </Link>
          <nav className="flex items-center gap-5">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="text-[13px] text-slate hover:text-ink">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/vi"
              target="_blank"
              className="font-mono text-[11px] uppercase tracking-wider text-slate hover:text-ink"
            >
              Xem site ↗
            </Link>
            <form action={logout}>
              <Button variant="ghost" size="sm" type="submit">
                Đăng xuất
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h1 className="text-[26px] font-medium tracking-[-0.02em]">{title}</h1>
          {action}
        </div>
        {children}
      </div>
    </div>
  );
}
