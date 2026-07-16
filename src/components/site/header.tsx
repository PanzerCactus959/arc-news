import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitch } from "./locale-switch";
import { routes, type AppLocale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

export function Header({
  locale,
  dict,
  alternates,
}: {
  locale: AppLocale;
  dict: Dictionary;
  alternates?: Partial<Record<AppLocale, string>>;
}) {
  const nav = [
    { href: `/${locale}/${routes.projects}`, label: dict.nav.projects },
    { href: `/${locale}/${routes.timeline}`, label: dict.nav.timeline },
    { href: `/${locale}/${routes.search}`, label: dict.nav.search },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/85 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-5">
        <Link href={`/${locale}`} className="shrink-0 font-mono text-[13px] font-medium tracking-[0.14em] text-ink">
          ARC<span className="text-signal">/</span>NEWS
        </Link>

        <nav aria-label={dict.nav.menu} className="flex items-center gap-5">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13px] text-slate transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <LocaleSwitch current={locale} alternates={alternates} label={dict.common.language} />
          <div className="hidden sm:block">
            <ThemeToggle
              labels={{
                light: dict.common.themeLight,
                dark: dict.common.themeDark,
                system: dict.common.themeSystem,
                theme: dict.common.theme,
              }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
