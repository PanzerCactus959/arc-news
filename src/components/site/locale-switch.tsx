"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type AppLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/**
 * `alternates` cho biết đường dẫn tương ứng của trang hiện tại ở mỗi ngôn ngữ.
 * Nếu một ngôn ngữ không có bản dịch, nút đó bị vô hiệu hoá — không đá về trang chủ,
 * vì đó là kiểu điều hướng làm người đọc mất chỗ.
 */
export function LocaleSwitch({
  current,
  alternates,
  label,
}: {
  current: AppLocale;
  alternates?: Partial<Record<AppLocale, string>>;
  label: string;
}) {
  const pathname = usePathname();

  function target(l: AppLocale) {
    if (alternates && alternates[l] !== undefined) return `/${l}${alternates[l]}`;
    if (alternates) return null;
    const rest = pathname.replace(/^\/(vi|en)/, "");
    return `/${l}${rest}`;
  }

  return (
    <div
      role="group"
      aria-label={label}
      className="flex border border-rule font-mono text-[10px] uppercase tracking-wider"
    >
      {locales.map((l) => {
        const href = target(l);
        const active = l === current;
        if (!href) {
          return (
            <span key={l} aria-disabled className="px-2 py-1 text-rule">
              {l}
            </span>
          );
        }
        return (
          <Link
            key={l}
            href={href}
            hrefLang={l}
            aria-current={active ? "true" : undefined}
            onClick={() => {
              document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; samesite=lax`;
            }}
            className={cn("px-2 py-1 transition-colors", active ? "bg-ink text-paper" : "text-slate hover:text-ink")}
          >
            {l}
          </Link>
        );
      })}
    </div>
  );
}
