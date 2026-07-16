import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SectionHead } from "@/components/site/section";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { getProjectBySlug } from "@/lib/db/projects";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { absoluteUrl, formatLedgerDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const project = await getProjectBySlug(locale, slug);
  if (!project) return {};

  const dbLocale = locale === "vi" ? "VI" : "EN";
  const t = project.translations.find((x) => x.locale === dbLocale)!;
  const alternates: Partial<Record<AppLocale, string>> = {};
  for (const tr of project.translations) {
    alternates[tr.locale === "VI" ? "vi" : "en"] = `/${routes.projects}/${tr.slug}`;
  }

  return buildMetadata({
    title: t.name,
    description: t.tagline,
    locale,
    path: `/${routes.projects}/${t.slug}`,
    alternates,
    image: project.logo?.url,
  });
}

export default async function ProjectPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const [dict, project] = await Promise.all([getDictionary(l), getProjectBySlug(l, slug)]);
  if (!project) notFound();

  const dbLocale = l === "vi" ? "VI" : "EN";
  const t = project.translations.find((x) => x.locale === dbLocale);
  if (!t) notFound();

  const cat = project.category.translations.find((x) => x.locale === dbLocale);
  const parent = project.category.parent?.translations.find((x) => x.locale === dbLocale);
  const articles = project.articles
    .map((ap) => ap.article)
    .filter((a) => a.status === "PUBLISHED" && a.translations.length > 0)
    .sort((a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0));

  const links = [
    { label: dict.projects.website, url: project.websiteUrl },
    { label: "X / Twitter", url: project.twitterUrl },
    { label: dict.projects.docs, url: project.docsUrl },
  ].filter((x) => !!x.url);

  return (
    <div className="mx-auto max-w-3xl px-5">
      <header className="border-b border-rule py-12">
        <nav aria-label="Breadcrumb" className="ledger-meta mb-6">
          <Link href={`/${l}`} className="hover:text-ink">
            {dict.nav.home}
          </Link>
          <Link href={`/${l}/${routes.projects}`} className="hover:text-ink">
            {dict.projects.title}
          </Link>
          {parent && <span>{parent.name}</span>}
        </nav>

        <div className="flex items-start gap-5">
          {project.logo ? (
            <Image
              src={project.logo.url}
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 border border-rule object-contain"
            />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center border border-rule font-mono text-[18px] text-slate">
              {t.name.slice(0, 1)}
            </span>
          )}
          <div>
            <h1 className="text-[30px] font-medium tracking-[-0.025em]">{t.name}</h1>
            <p className="mt-2 text-[16px] text-slate">{t.tagline}</p>
          </div>
        </div>

        <div className="ledger-meta mt-7 border-t border-rule pt-4">
          {cat && (
            <Link href={`/${l}/${routes.category}/${cat.slug}`} className="hover:text-ink">
              {cat.name}
            </Link>
          )}
          {project.lastVerifiedAt && (
            <span>
              {dict.projects.verified} {formatLedgerDate(project.lastVerifiedAt)}
            </span>
          )}
        </div>

        {links.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.url!}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="border border-rule px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-slate hover:border-signal hover:text-signal"
              >
                {link.label} ↗
              </a>
            ))}
          </div>
        )}
      </header>

      {t.contentHtml && (
        <div className="prose-arc py-10" dangerouslySetInnerHTML={{ __html: t.contentHtml }} />
      )}

      {articles.length > 0 && (
        <section className="border-t border-rule py-10 pb-16">
          <SectionHead title={dict.article.related} />
          <div className="mt-2">
            {articles.map((a) => {
              const at = a.translations[0];
              return (
                <article key={a.id} className="ledger-row">
                  <div className="ledger-index">{a.publishedAt ? formatLedgerDate(a.publishedAt) : "—"}</div>
                  <div>
                    <h3 className="text-[16px] font-medium leading-snug">
                      <Link href={`/${l}/${routes.article}/${at.slug}`} className="hover:text-signal">
                        {at.title}
                      </Link>
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[13px] text-slate">{at.excerpt}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: dict.nav.home, url: absoluteUrl(`/${l}`) },
              { name: dict.projects.title, url: absoluteUrl(`/${l}/${routes.projects}`) },
              { name: t.name, url: absoluteUrl(`/${l}/${routes.projects}/${t.slug}`) },
            ])
          ),
        }}
      />
    </div>
  );
}
