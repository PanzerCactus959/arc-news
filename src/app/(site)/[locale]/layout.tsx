import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Instrument_Sans, Newsreader, IBM_Plex_Mono } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { themeScript } from "@/components/site/theme-toggle";
import { getDictionary } from "@/i18n/get-dictionary";
import { isLocale, locales, type AppLocale } from "@/i18n/config";
import { organizationJsonLd } from "@/lib/seo";
import { absoluteUrl } from "@/lib/utils";
import "../../globals.css";

const instrument = Instrument_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-instrument", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], variable: "--font-newsreader", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl()),
  title: { default: process.env.NEXT_PUBLIC_SITE_NAME ?? "ARC News", template: `%s — ${process.env.NEXT_PUBLIC_SITE_NAME ?? "ARC News"}` },
};

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale as AppLocale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${instrument.variable} ${newsreader.variable} ${plexMono.variable}`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-3 focus:py-2 focus:text-paper"
        >
          {locale === "vi" ? "Tới nội dung chính" : "Skip to content"}
        </a>
        <Header locale={locale as AppLocale} dict={dict} />
        <main id="main">{children}</main>
        <Footer locale={locale as AppLocale} dict={dict} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }}
        />
        <Analytics />
      </body>
    </html>
  );
}
