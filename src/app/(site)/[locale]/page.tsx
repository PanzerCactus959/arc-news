import Link from "next/link";
import { notFound } from "next/navigation";
import { LedgerList } from "@/components/site/ledger-list";
import { SectionHead } from "@/components/site/section";
import { SearchForm } from "@/components/site/search-form";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import {
  getFeaturedArticles,
  getLatestArticles,
  getMostReadArticles,
  getTrendingArticles,
} from "@/lib/db/articles";
import { getCategoryTree } from "@/lib/db/taxonomy";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return buildMetadata({
    title: `${process.env.NEXT_PUBLIC_SITE_NAME ?? "ARC News"} — ${dict.home.tagline}`,
    description: dict.home.tagline,
    locale,
    path: "",
    alternates: { vi: "", en: "" },
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const dict = await getDictionary(l);
  const [featured, latest, trending, mostRead, tree] = await Promise.all([
    getFeaturedArticles(l, 3),
    getLatestArticles(l, 20),
    getTrendingArticles(l, 5),
    getMostReadArticles(l, 5),
    getCategoryTree(l),
  ]);

  const dbLocale = l === "vi" ? "VI" : "EN";

  return (
    <div className="mx-auto max-w-5xl px-5">
      {/* Hero: một dòng khai báo, không phải slogan marketing. */}
      <section className="border-b border-rule py-14">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">
          {l === "vi" ? "Sổ cái hệ sinh thái Arc" : "The Arc ecosystem ledger"}
        </p>
        <h1 className="mt-4 max-w-2xl text-[34px] font-medium leading-[1.15] tracking-[-0.025em] sm:text-[44px]">
          {dict.home.tagline}
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate">
          {l === "vi"
            ? "Arc là Layer-1 của Circle dành cho tài chính stablecoin: USDC làm gas, finality dưới một giây. Mỗi bút toán ở đây là một bài viết."
            : "Arc is Circle's Layer-1 for stablecoin finance: USDC as gas, sub-second finality. Every entry below is one article."}
        </p>
        <div className="mt-7 max-w-md">
          <SearchForm
            locale={l}
            placeholder={dict.search.placeholder}
            submit={dict.search.submit}
          />
        </div>
      </section>

      {featured.length > 0 && (
        <section className="py-12">
          <SectionHead title={dict.home.featured} />
          <LedgerList items={featured} locale={l} dict={dict} showCover />
        </section>
      )}

      <div className="grid gap-12 py-12 lg:grid-cols-[1fr_240px]">
        <section>
          <SectionHead title={dict.home.latest} />
          <LedgerList items={latest} locale={l} dict={dict} />
        </section>

        <aside className="space-y-12">
          {trending.length > 0 && (
            <div>
              <SectionHead title={dict.home.trending} />
              <ol className="mt-3 space-y-3 border-t border-rule pt-4">
                {trending.map((a, i) => {
                  const t = a.translations.find((x) => x.locale === dbLocale);
                  if (!t) return null;
                  return (
                    <li key={a.id} className="flex gap-3">
                      <span className="font-mono text-[11px] text-signal">{String(i + 1).padStart(2, "0")}</span>
                      <Link
                        href={`/${l}/${routes.article}/${t.slug}`}
                        className="text-[13px] leading-snug text-ink hover:text-signal"
                      >
                        {t.title}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {mostRead.length > 0 && (
            <div>
              <SectionHead title={dict.home.mostRead} />
              <ol className="mt-3 space-y-3 border-t border-rule pt-4">
                {mostRead.map((a) => {
                  const t = a.translations.find((x) => x.locale === dbLocale);
                  if (!t) return null;
                  return (
                    <li key={a.id}>
                      <Link
                        href={`/${l}/${routes.article}/${t.slug}`}
                        className="text-[13px] leading-snug text-ink hover:text-signal"
                      >
                        {t.title}
                      </Link>
                      <span className="ml-2 font-mono text-[10px] text-slate">
                        {a.viewCount.toLocaleString(l)}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div>
            <SectionHead title={dict.home.categories} />
            <div className="mt-3 space-y-4 border-t border-rule pt-4">
              {tree.map((root) => (
                <div key={root.id}>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate">
                    {root.translations[0]?.name}
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {root.children.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={`/${l}/${routes.category}/${child.translations[0]?.slug ?? ""}`}
                          className="text-[13px] text-ink hover:text-signal"
                        >
                          {child.translations[0]?.name}
                        </Link>
                        <span className="ml-1.5 font-mono text-[10px] text-slate">{child._count.articles}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
