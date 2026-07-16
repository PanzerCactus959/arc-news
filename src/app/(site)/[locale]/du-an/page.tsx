import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SectionHead } from "@/components/site/section";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { getProjects, getTrendingProjects } from "@/lib/db/projects";
import { buildMetadata } from "@/lib/seo";
import { formatLedgerDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return buildMetadata({
    title: dict.projects.title,
    description: dict.projects.subtitle,
    locale,
    path: `/${routes.projects}`,
    alternates: { vi: `/${routes.projects}`, en: `/${routes.projects}` },
  });
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const [dict, projects, trending] = await Promise.all([
    getDictionary(l),
    getProjects(l),
    getTrendingProjects(l, 6),
  ]);

  // Gom theo danh mục cha để phản chiếu đúng cách arc.io phân loại.
  const groups = new Map<string, typeof projects>();
  for (const p of projects) {
    const key = p.category.parent?.translations[0]?.name ?? p.category.translations[0]?.name ?? "—";
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }

  return (
    <div className="mx-auto max-w-5xl px-5">
      <header className="border-b border-rule py-12">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">
          {l === "vi" ? "Danh bạ" : "Directory"}
        </p>
        <h1 className="mt-4 text-[32px] font-medium tracking-[-0.025em]">{dict.projects.title}</h1>
        <p className="mt-3 max-w-xl text-[15px] text-slate">{dict.projects.subtitle}</p>
      </header>

      {trending.length > 0 && (
        <section className="border-b border-rule py-10">
          <SectionHead title={dict.projects.trending} />
          <ul className="mt-4 grid gap-px bg-rule sm:grid-cols-2 lg:grid-cols-3">
            {trending.map((p) => {
              const t = p.translations[0];
              if (!t) return null;
              return (
                <li key={p.id} className="bg-paper p-4">
                  <Link href={`/${l}/${routes.projects}/${t.slug}`} className="group flex items-start gap-3">
                    {p.logo ? (
                      <Image src={p.logo.url} alt="" width={28} height={28} className="mt-0.5 border border-rule" />
                    ) : (
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-rule font-mono text-[11px] text-slate">
                        {t.name.slice(0, 1)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium group-hover:text-signal">{t.name}</p>
                      <p className="mt-0.5 line-clamp-1 text-[12px] text-slate">{t.tagline}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-signal">
                        {dict.projects.mentions.replace("{n}", String(p.mentions))}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {projects.length === 0 ? (
        <p className="py-16 text-[14px] text-slate">{dict.projects.empty}</p>
      ) : (
        [...groups.entries()].map(([group, items]) => (
          <section key={group} className="py-10">
            <SectionHead title={group} />
            <div className="mt-2">
              {items.map((p) => {
                const t = p.translations[0];
                if (!t) return null;
                return (
                  <article key={p.id} className="ledger-row !grid-cols-[1fr_auto] items-start">
                    <div className="flex gap-4">
                      {p.logo ? (
                        <Image src={p.logo.url} alt="" width={32} height={32} className="mt-0.5 h-8 w-8 shrink-0 border border-rule object-contain" />
                      ) : (
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-rule font-mono text-[12px] text-slate">
                          {t.name.slice(0, 1)}
                        </span>
                      )}
                      <div>
                        <h3 className="text-[16px] font-medium">
                          <Link href={`/${l}/${routes.projects}/${t.slug}`} className="hover:text-signal">
                            {t.name}
                          </Link>
                        </h3>
                        <p className="mt-1 text-[14px] text-slate">{t.tagline}</p>
                        <div className="ledger-meta mt-2">
                          <span>{p.category.translations[0]?.name}</span>
                          <span>{dict.projects.mentions.replace("{n}", String(p._count.articles))}</span>
                          {p.lastVerifiedAt && (
                            <span>
                              {dict.projects.verified} {formatLedgerDate(p.lastVerifiedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {p.websiteUrl && (
                      <a
                        href={p.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="font-mono text-[11px] uppercase tracking-wider text-slate hover:text-signal"
                      >
                        {dict.projects.website} ↗
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
