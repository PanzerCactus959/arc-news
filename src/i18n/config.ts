export const locales = ["vi", "en"] as const;
export type AppLocale = (typeof locales)[number];
export const defaultLocale: AppLocale = "vi";

export function isLocale(value: string): value is AppLocale {
  return (locales as readonly string[]).includes(value);
}

/** Ánh xạ locale URL <-> enum Prisma. */
export function toDbLocale(locale: AppLocale): "VI" | "EN" {
  return locale === "vi" ? "VI" : "EN";
}
export function fromDbLocale(locale: "VI" | "EN"): AppLocale {
  return locale === "VI" ? "vi" : "en";
}

/** Đường dẫn giữ nguyên cho cả 2 ngôn ngữ — đơn giản hoá routing và tránh sai canonical. */
export const routes = {
  article: "bai-viet",
  category: "danh-muc",
  tag: "tag",
  search: "tim-kiem",
  projects: "du-an",
  timeline: "timeline",
} as const;

export function href(locale: AppLocale, path = "") {
  return `/${locale}${path}`;
}
