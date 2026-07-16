import { notFound } from "next/navigation";
import { LedgerList } from "@/components/site/ledger-list";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { getArticlesByCategory } from "@/lib/db/articles";
import { getCategoryBySlug } from "@/lib/db/taxonomy";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const category = await getCategoryBySlug(locale, slug);
  if (!category) return {};

  const dbLocale = locale === "vi" ? "VI" : "EN";
  const tr = category.translations.find((t) => t.locale === dbLocale)!;
  const alternates: Partial<Record<AppLocale, string>> = {};
  for (const t of category.translations) {
    alternates[t.locale === "VI" ? "vi" : "en"] = `/${routes.category}/${t.slug}`;
  }

  return buildMetadata({
    title: tr.name,
    description: tr.description ?? `${tr.name} — ARC News`,
    locale,
    path: `/${routes.category}/${tr.slug}`,
    alternates,
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale, slug } = await params;
  const { page: pageRaw } = await searchParams;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const page = Math.max(1, Number(pageRaw ?? 1) || 1);
  const perPage = 20;

  const [dict, category] = await Promise.all([getDictionary(l), getCategoryBySlug(l, slug)]);
  if (!category) notFound();

  const articles = await getArticlesByCategory(l, slug, perPage, (page - 1) * perPage);
  const dbLocale = l === "vi" ? "VI" : "EN";
  const tr = category.translations.find((t) => t.locale === dbLocale)!;
  const parent = category.parent?.translations.find((t) => t.locale === dbLocale);

  return (
    <div className="mx-auto max-w-5xl px-5">
      <header className="border-b border-rule py-12">
        {parent && <p className="ledger-meta mb-3">{parent.name}</p>}
        <h1 className="text-[32px] font-medium tracking-[-0.025em]">{tr.name}</h1>
        {tr.description && <p className="mt-3 max-w-2xl text-[15px] text-slate">{tr.description}</p>}
        <p className="ledger-meta mt-5">
          <span>{dict.category.articles.replace("{n}", String(category._count.articles))}</span>
        </p>
      </header>

      <section className="py-10">
        <LedgerList items={articles} locale={l} dict={dict} />
      </section>

      <nav className="ledger-meta pb-12">
        {page > 1 && (
          <a href={`?page=${page - 1}`} className="hover:text-ink">
            ← {dict.common.prev}
          </a>
        )}
        <span>
          {dict.common.page} {page}
        </span>
        {articles.length === perPage && (
          <a href={`?page=${page + 1}`} className="hover:text-ink">
            {dict.common.next} →
          </a>
        )}
      </nav>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: dict.nav.home, url: absoluteUrl(`/${l}`) },
              { name: tr.name, url: absoluteUrl(`/${l}/${routes.category}/${tr.slug}`) },
            ])
          ),
        }}
      />
    </div>
  );
}
