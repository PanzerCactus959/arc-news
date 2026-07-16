import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, routes, type AppLocale } from "@/i18n/config";
import { getTimeline } from "@/lib/db/timeline";
import { buildMetadata } from "@/lib/seo";
import { formatLedgerDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return buildMetadata({
    title: dict.timeline.title,
    description: dict.timeline.subtitle,
    locale,
    path: `/${routes.timeline}`,
    alternates: { vi: `/${routes.timeline}`, en: `/${routes.timeline}` },
  });
}

const dot: Record<string, string> = {
  MILESTONE: "bg-signal",
  MAJOR: "bg-ink",
  MINOR: "bg-rule",
};

export default async function TimelinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as AppLocale;

  const [dict, events] = await Promise.all([getDictionary(l), getTimeline(l)]);

  return (
    <div className="mx-auto max-w-3xl px-5">
      <header className="border-b border-rule py-12">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">
          {l === "vi" ? "Lịch sử" : "History"}
        </p>
        <h1 className="mt-4 text-[32px] font-medium tracking-[-0.025em]">{dict.timeline.title}</h1>
        <p className="mt-3 text-[15px] text-slate">{dict.timeline.subtitle}</p>
      </header>

      {events.length === 0 ? (
        <p className="py-16 text-[14px] text-slate">{dict.timeline.empty}</p>
      ) : (
        <ol className="relative py-10 pb-20">
          <div className="absolute bottom-20 left-[75px] top-14 w-px bg-rule" aria-hidden />
          {events.map((e) => {
            const t = e.translations[0];
            if (!t) return null;
            const project = e.project?.translations[0];
            const article = e.article?.status === "PUBLISHED" ? e.article.translations[0] : null;

            return (
              <li key={e.id} className="relative grid grid-cols-[70px_1fr] gap-6 py-5">
                <time className="font-mono text-[11px] leading-6 tracking-wide text-slate">
                  {formatLedgerDate(e.happenedAt)}
                </time>
                <div className="relative pl-6">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-[-3.5px] top-[9px] h-[7px] w-[7px] rounded-full ring-4 ring-paper",
                      dot[e.importance]
                    )}
                  />
                  <h2 className="text-[16px] font-medium leading-snug">{t.title}</h2>
                  {t.description && <p className="mt-1.5 text-[14px] leading-relaxed text-slate">{t.description}</p>}
                  <div className="ledger-meta mt-2">
                    {project && (
                      <Link href={`/${l}/${routes.projects}/${project.slug}`} className="hover:text-ink">
                        {project.name}
                      </Link>
                    )}
                    {article && (
                      <Link href={`/${l}/${routes.article}/${article.slug}`} className="text-signal hover:underline">
                        {dict.common.readMore} →
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
