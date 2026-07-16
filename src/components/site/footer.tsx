import Link from "next/link";
import type { AppLocale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

export function Footer({ locale, dict }: { locale: AppLocale; dict: Dictionary }) {
  return (
    <footer className="mt-20 border-t border-rule">
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div className="max-w-md">
            <p className="font-mono text-[13px] tracking-[0.14em] text-ink">
              ARC<span className="text-signal">/</span>NEWS
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-slate">{dict.footer.about}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-slate">{dict.footer.disclaimer}</p>
          </div>

          <div className="ledger-meta !flex-col !items-start !gap-2">
            <Link href={`/${locale}/rss.xml`} className="hover:text-ink before:!content-none">
              {dict.common.rss}
            </Link>
            <a
              href="https://www.arc.io"
              rel="noopener noreferrer nofollow"
              target="_blank"
              className="hover:text-ink"
            >
              arc.io ↗
            </a>
            <a
              href="https://docs.arc.io"
              rel="noopener noreferrer nofollow"
              target="_blank"
              className="hover:text-ink"
            >
              docs.arc.io ↗
            </a>
          </div>
        </div>

        <p className="ledger-meta mt-10 border-t border-rule pt-5">
          <span>
            © {new Date().getFullYear()} ARC News. {dict.footer.rights}
          </span>
        </p>
      </div>
    </footer>
  );
}
