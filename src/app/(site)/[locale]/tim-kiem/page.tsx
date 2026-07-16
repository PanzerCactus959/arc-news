import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchForm } from "@/components/site/search-form";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { searchArticles } from "@/lib/db/search";
import { formatLedgerDate } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";

/** Tìm kiếm luôn động, không cache — kết quả phụ thuộc truy vấn. */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return {
    ...buildMetadata({
      title: dict.search.title,
      description: dict.search.placeholder,
      locale,
      path: `/${routes.search}`,
      alternates: { vi: `/${routes.search}`, en: `/${routes.search}` },
    }),
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { locale } = await params;
  const { q, page: pageRaw } = await searchParams;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const dict = await getDictionary(l);
  const query = (q ?? "").trim().slice(0, 120);
  const page = Math.max(1, Number(pageRaw ?? 1) || 1);
  const perPage = 20;

  const result = query ? await searchArticles(l, query, page, perPage) : null;

  return (
    <div className="mx-auto max-w-3xl px-5">
      <header className="border-b border-rule py-12">
        <h1 className="text-[32px] font-medium tracking-[-0.025em]">{dict.search.title}</h1>
        <div className="mt-6">
          <SearchForm
            locale={l}
            defaultValue={query}
            placeholder={dict.search.placeholder}
            submit={dict.search.submit}
            autoFocus
          />
        </div>
      </header>

      <section className="py-10 pb-16">
        {!query && <p className="text-[14px] text-slate">{dict.search.hint}</p>}

        {result && (
          <>
            <p className="ledger-meta mb-6">
              <span>
                {dict.search.resultsFor} “{query}”
              </span>
              <span>{dict.search.count.replace("{n}", String(result.total))}</span>
            </p>

            {result.hits.length === 0 ? (
              <p className="border-t border-rule py-10 text-[14px] text-slate">{dict.search.empty}</p>
            ) : (
              <div>
                {result.hits.map((hit) => (
                  <article key={hit.id} className="ledger-row">
                    <div className="ledger-index">{formatLedgerDate(hit.publishedAt)}</div>
                    <div>
                      <h2 className="text-[17px] font-medium leading-snug">
                        <Link href={`/${l}/${routes.article}/${hit.slug}`} className="hover:text-signal">
                          {hit.title}
                        </Link>
                      </h2>
                      <p className="mt-1.5 line-clamp-2 text-[14px] text-slate">{hit.excerpt}</p>
                      <div className="ledger-meta mt-2.5">
                        <span>{dict.article.readingTime.replace("{n}", String(hit.readingTime))}</span>
                      </div>
                    </div>
                  </article>
                ))}

                <nav className="ledger-meta mt-8">
                  {page > 1 && (
                    <a href={`?q=${encodeURIComponent(query)}&page=${page - 1}`} className="hover:text-ink">
                      ← {dict.common.prev}
                    </a>
                  )}
                  <span>
                    {dict.common.page} {page}
                  </span>
                  {page * perPage < result.total && (
                    <a href={`?q=${encodeURIComponent(query)}&page=${page + 1}`} className="hover:text-ink">
                      {dict.common.next} →
                    </a>
                  )}
                </nav>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
