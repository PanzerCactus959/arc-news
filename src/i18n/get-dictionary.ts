import "server-only";
import type { AppLocale } from "./config";

const dictionaries = {
  vi: () => import("./dictionaries/vi.json").then((m) => m.default),
  en: () => import("./dictionaries/en.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<typeof dictionaries.vi>>;

export async function getDictionary(locale: AppLocale): Promise<Dictionary> {
  return dictionaries[locale]();
}
