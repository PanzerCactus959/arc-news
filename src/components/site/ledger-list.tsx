import Link from "next/link";
import Image from "next/image";
import { formatLedgerDate } from "@/lib/utils";
import { routes, type AppLocale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

type Item = {
  id: string;
  publishedAt: Date | null;
  viewCount?: number;
  coverMedia?: { url: string; alt: string | null } | null;
  category?: { translations: { locale: string; name: string; slug: string }[] } | null;
  translations: { locale: string; slug: string; title: string; excerpt: string; readingTime: number }[];
};

function pick(item: Item, locale: AppLocale) {
  const want = locale === "vi" ? "VI" : "EN";
  return item.translations.find((t) => t.locale === want) ?? item.translations[0];
}

/**
 * Danh sách bài viết dạng sổ cái: một dòng, một bút toán.
 * Cột trái là ngày ở dạng ISO — cùng ngôn ngữ với mọi hệ thống thanh toán.
 */
export function LedgerList({
  items,
  locale,
  dict,
  showCover = false,
}: {
  items: Item[];
  locale: AppLocale;
  dict: Dictionary;
  showCover?: boolean;
}) {
  if (items.length === 0) {
    return <p className="border-t border-rule py-10 text-[14px] text-slate">{dict.home.empty}</p>;
  }

  return (
    <div>
      {items.map((item) => {
        const t = pick(item, locale);
        if (!t) return null;
        const cat = item.category?.translations.find((c) => c.locale === (locale === "vi" ? "VI" : "EN"));

        return (
          <article key={item.id} className="ledger-row group">
            <div className="ledger-index">
              {item.publishedAt ? formatLedgerDate(item.publishedAt) : "—"}
            </div>

            <div className="flex gap-5">
              <div className="min-w-0 flex-1">
                <h3 className="text-[17px] font-medium leading-snug tracking-[-0.01em]">
                  <Link
                    href={`/${locale}/${routes.article}/${t.slug}`}
                    className="decoration-rule underline-offset-4 group-hover:underline"
                  >
                    {t.title}
                  </Link>
                </h3>
                <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-slate">{t.excerpt}</p>
                <div className="ledger-meta mt-2.5">
                  {cat && (
                    <Link href={`/${locale}/${routes.category}/${cat.slug}`} className="hover:text-ink">
                      {cat.name}
                    </Link>
                  )}
                  <span>{dict.article.readingTime.replace("{n}", String(t.readingTime))}</span>
                  {typeof item.viewCount === "number" && item.viewCount > 0 && (
                    <span>
                      {item.viewCount.toLocaleString(locale)} {dict.article.views}
                    </span>
                  )}
                </div>
              </div>

              {showCover && item.coverMedia && (
                <Link
                  href={`/${locale}/${routes.article}/${t.slug}`}
                  className="relative hidden h-[76px] w-[120px] shrink-0 border border-rule sm:block"
                  aria-hidden
                  tabIndex={-1}
                >
                  <Image
                    src={item.coverMedia.url}
                    alt=""
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
