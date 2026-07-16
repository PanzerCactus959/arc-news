import { notFound } from "next/navigation";
import { LedgerList } from "@/components/site/ledger-list";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { getArticlesByTag } from "@/lib/db/articles";
import { getTagBySlug } from "@/lib/db/taxonomy";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const tag = await getTagBySlug(locale, slug);
  if (!tag) return {};

  const dbLocale = locale === "vi" ? "VI" : "EN";
  const tr = tag.translations.find((t) => t.locale === dbLocale)!;
  const alternates: Partial<Record<AppLocale, string>> = {};
  for (const t of tag.translations) alternates[t.locale === "VI" ? "vi" : "en"] = `/${routes.tag}/${t.slug}`;

  return buildMetadata({
    title: `#${tr.name}`,
    description: `${tr.name} — ARC News`,
    locale,
    path: `/${routes.tag}/${tr.slug}`,
    alternates,
  });
}

export default async function TagPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const [dict, tag] = await Promise.all([getDictionary(l), getTagBySlug(l, slug)]);
  if (!tag) notFound();

  const articles = await getArticlesByTag(l, slug, 40);
  const tr = tag.translations.find((t) => t.locale === (l === "vi" ? "VI" : "EN"))!;

  return (
    <div className="mx-auto max-w-5xl px-5">
      <header className="border-b border-rule py-12">
        <p className="ledger-meta mb-3">{dict.article.tags}</p>
        <h1 className="text-[32px] font-medium tracking-[-0.025em]">#{tr.name}</h1>
        <p className="ledger-meta mt-5">
          <span>{dict.category.articles.replace("{n}", String(tag._count.articles))}</span>
        </p>
      </header>
      <section className="py-10 pb-16">
        <LedgerList items={articles} locale={l} dict={dict} />
      </section>
    </div>
  );
}
