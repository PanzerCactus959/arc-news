import Link from "next/link";
import { cn } from "@/lib/utils";

/** Tiêu đề mục: nhãn mono nhỏ, kẻ ngang — không phải heading to đùng. */
export function SectionHead({
  title,
  href,
  more,
  className,
}: {
  title: string;
  href?: string;
  more?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-1 flex items-baseline justify-between gap-4", className)}>
      <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink">{title}</h2>
      {href && more && (
        <Link href={href} className="font-mono text-[11px] uppercase tracking-wider text-slate hover:text-ink">
          {more} →
        </Link>
      )}
    </div>
  );
}
