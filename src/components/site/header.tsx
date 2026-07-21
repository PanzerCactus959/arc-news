"use client";

import { useState } from "react";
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
  const [open, setOpen] = useState(false);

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

        {/* Menu ngang: chỉ hiện từ tablet trở lên */}
        <nav aria-label={dict.nav.menu} className="hidden items-center gap-5 sm:flex">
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
          <div className="hidden sm:block">
            <LocaleSwitch current={locale} alternates={alternates} label={dict.common.language} />
          </div>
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

          {/* Nút menu: chỉ hiện trên di động */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={dict.nav.menu}
            className="flex h-8 w-8 items-center justify-center border border-rule sm:hidden"
          >
            <span className="sr-only">{dict.nav.menu}</span>
            {open ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            ) : (
              <svg width="16" height="12" viewBox="0 0 16 12" fill="none" aria-hidden>
                <path d="M0 1H16M0 6H16M0 11H16" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Menu sổ dọc trên di động */}
      {open && (
        <div className="border-t border-rule px-5 py-4 sm:hidden">
          <nav aria-label={dict.nav.menu} className="flex flex-col gap-3">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="text-[14px] text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-3 border-t border-rule pt-4">
            <LocaleSwitch current={locale} alternates={alternates} label={dict.common.language} />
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
      )}
    </header>
  );
}
