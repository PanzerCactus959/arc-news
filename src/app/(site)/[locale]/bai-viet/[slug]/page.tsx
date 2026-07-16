import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { LedgerList } from "@/components/site/ledger-list";
import { SectionHead } from "@/components/site/section";
import { Toc } from "@/components/site/toc";
import { ViewBeacon } from "@/components/site/view-beacon";
import { LocaleSwitch } from "@/components/site/locale-switch";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { getArticleBySlug, getRelatedArticles, getAllPublishedSlugs } from "@/lib/db/articles";
import { buildToc } from "@/lib/toc";
import { articleJsonLd, breadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { absoluteUrl, formatDate, formatLedgerDate } from "@/lib/utils";

/** Chỉ pre-render 200 bài mới nhất mỗi ngôn ngữ; phần còn lại render on-demand rồi cache. */
export const dynamicParams = true;
export const revalidate = 3600;

export async function generateStaticParams() {
  const [vi, en] = await Promise.all([getAllPublishedSlugs("vi", 200), getAllPublishedSlugs("en", 200)]);
  return [
    ...vi.map((t) => ({ locale: "vi", slug: t.slug })),
    ...en.map((t) => ({ locale: "en", slug: t.slug })),
  ];
}

async function load(locale: string, slug: string) {
  if (!isLocale(locale)) return null;
  const article = await getArticleBySlug(locale, slug);
  if (!article) return null;
  return { article, locale: locale as AppLocale };
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const data = await load(locale, slug);
  if (!data) return {};

  const { article, locale: l } = data;
  const dbLocale = l === "vi" ? "VI" : "EN";
  const t = article.translations.find((x) => x.locale === dbLocale)!;

  const alternates: Partial<Record<AppLocale, string>> = {};
  for (const tr of article.translations) {
    alternates[tr.locale === "VI" ? "vi" : "en"] = `/${routes.article}/${tr.slug}`;
  }

  return buildMetadata({
    title: t.seoTitle || t.title,
    description: t.seoDescription || t.excerpt,
    locale: l,
    path: `/${routes.article}/${t.slug}`,
    alternates,
    image: article.coverMedia?.url,
    type: "article",
    publishedTime: article.publishedAt?.toISOString(),
    modifiedTime: article.updatedAt.toISOString(),
  });
}

export default async function ArticlePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const data = await load(locale, slug);
  if (!data) notFound();

  const { article, locale: l } = data;
  const dbLocale = l === "vi" ? "VI" : "EN";
  const t = article.translations.find((x) => x.locale === dbLocale);
  if (!t) notFound();

  const dict = await getDictionary(l);
  const { html, toc } = buildToc(t.contentHtml);
  const related = await getRelatedArticles(l, article.id, article.category.id, 4);

  const cat = article.category.translations.find((c) => c.locale === dbLocale);
  const alternates: Partial<Record<AppLocale, string>> = {};
  for (const tr of article.translations) {
    alternates[tr.locale === "VI" ? "vi" : "en"] = `/${routes.article}/${tr.slug}`;
  }

  const url = absoluteUrl(`/${l}/${routes.article}/${t.slug}`);

  return (
    <div className="mx-auto max-w-5xl px-5">
      <ViewBeacon articleId={article.id} />

      <article>
        <header className="border-b border-rule py-12">
          <nav aria-label="Breadcrumb" className="ledger-meta mb-6">
            <Link href={`/${l}`} className="hover:text-ink">
              {dict.nav.home}
            </Link>
            {cat && (
              <Link href={`/${l}/${routes.category}/${cat.slug}`} className="hover:text-ink">
                {cat.name}
              </Link>
            )}
          </nav>

          <h1 className="max-w-3xl text-[32px] font-medium leading-[1.15] tracking-[-0.025em] sm:text-[42px]">
            {t.title}
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-slate">{t.excerpt}</p>

          {/* Dải biên lai: đây là chữ ký của trang. */}
          <div className="ledger-meta mt-7 border-t border-rule pt-4">
            <span>{article.author.name}</span>
            <span>{article.publishedAt ? formatLedgerDate(article.publishedAt) : "—"}</span>
            <span>{dict.article.readingTime.replace("{n}", String(t.readingTime))}</span>
            <span>
              {article.viewCount.toLocaleString(l)} {dict.article.views}
            </span>
            <span className="!ml-auto before:!content-none">
              <LocaleSwitch current={l} alternates={alternates} label={dict.common.language} />
            </span>
          </div>

          {article.translations.length === 1 && (
            <p className="mt-4 border-l-2 border-signal bg-signal-soft px-3 py-2 text-[13px] text-ink-soft">
              {dict.article.notTranslated}
            </p>
          )}
        </header>

        {article.coverMedia && (
          <div className="relative mt-10 aspect-[16/9] w-full border border-rule">
            <Image
              src={article.coverMedia.url}
              alt={article.coverMedia.alt ?? t.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
            />
          </div>
        )}

        <div className="grid gap-14 py-12 lg:grid-cols-[200px_1fr]">
          <div className="order-2 lg:order-1">
            <Toc items={toc} title={dict.article.toc} />
          </div>

          <div className="order-1 max-w-[68ch] lg:order-2">
            <div className="prose-arc" dangerouslySetInnerHTML={{ __html: html }} />

            {article.sourceUrl && (
              <div className="mt-12 border-t border-rule pt-5">
                <p className="ledger-meta mb-2">{dict.article.source}</p>
                <a
                  href={article.sourceUrl}
                  rel="noopener noreferrer nofollow"
                  target="_blank"
                  className="break-all text-[13px] text-signal underline underline-offset-4"
                >
                  {article.sourceUrl}
                </a>
              </div>
            )}

            {article.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <span className="ledger-meta">{dict.article.tags}</span>
                {article.tags.map(({ tag }) => {
                  const tt = tag.translations.find((x) => x.locale === dbLocale);
                  if (!tt) return null;
                  return (
                    <Link
                      key={tag.id}
                      href={`/${l}/${routes.tag}/${tt.slug}`}
                      className="border border-rule px-2 py-1 font-mono text-[11px] text-slate hover:border-signal hover:text-signal"
                    >
                      {tt.name}
                    </Link>
                  );
                })}
              </div>
            )}

            {article.projects.length > 0 && (
              <div className="mt-10 border-t border-rule pt-6">
                <SectionHead title={dict.article.relatedProjects} />
                <ul className="mt-3">
                  {article.projects.map(({ project }) => {
                    const pt = project.translations.find((x) => x.locale === dbLocale);
                    if (!pt) return null;
                    return (
                      <li key={project.id} className="border-t border-rule py-3">
                        <Link
                          href={`/${l}/${routes.projects}/${pt.slug}`}
                          className="text-[14px] font-medium text-ink hover:text-signal"
                        >
                          {pt.name}
                        </Link>
                        <p className="mt-0.5 text-[13px] text-slate">{pt.tagline}</p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-rule py-12">
          <SectionHead title={dict.article.related} />
          <LedgerList items={related} locale={l} dict={dict} />
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            articleJsonLd({
              title: t.title,
              description: t.excerpt,
              url,
              image: article.coverMedia?.url,
              authorName: article.author.name,
              publishedTime: (article.publishedAt ?? article.updatedAt).toISOString(),
              modifiedTime: article.updatedAt.toISOString(),
              locale: l,
            })
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: dict.nav.home, url: absoluteUrl(`/${l}`) },
              ...(cat ? [{ name: cat.name, url: absoluteUrl(`/${l}/${routes.category}/${cat.slug}`) }] : []),
              { name: t.title, url },
            ])
          ),
        }}
      />
    </div>
  );
}
