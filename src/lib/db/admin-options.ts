import "server-only";
import { getAllCategoriesFlat, getAllTagsFlat } from "./taxonomy";
import { getAllProjectsFlat } from "./projects";

/** Gom các danh sách chọn cho form admin, hiển thị nhãn "Cha › Con". */
export async function getFormOptions() {
  const [categories, tags, projects] = await Promise.all([
    getAllCategoriesFlat(),
    getAllTagsFlat(),
    getAllProjectsFlat(),
  ]);

  const nameOf = (translations: { locale: string; name: string }[]) =>
    translations.find((t) => t.locale === "VI")?.name ?? translations[0]?.name ?? "—";

  const byId = new Map(categories.map((c) => [c.id, c]));

  return {
    categories: categories.map((c) => {
      const parent = c.parentId ? byId.get(c.parentId) : null;
      const label = parent ? `${nameOf(parent.translations)} › ${nameOf(c.translations)}` : nameOf(c.translations);
      return { id: c.id, label };
    }),
    tags: tags.map((t) => ({ id: t.id, label: nameOf(t.translations) })),
    projects: projects.map((p) => ({ id: p.id, label: nameOf(p.translations) })),
    rawCategories: categories,
  };
}
