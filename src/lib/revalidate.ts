import { revalidateTag } from "next/cache";

export const tags = {
  home: "home",
  article: (id: string) => `article:${id}`,
  articleSlug: (locale: string, slug: string) => `article:${locale}:${slug}`,
  category: (id: string) => `category:${id}`,
  categories: "categories",
  tags: "tags",
  projects: "projects",
  project: (id: string) => `project:${id}`,
  timeline: "timeline",
  trending: "trending",
};

/** Gọi sau mọi thao tác ghi bài để trang tĩnh cập nhật ngay. */
export function revalidateArticle(articleId: string, categoryId?: string) {
  revalidateTag(tags.article(articleId));
  revalidateTag(tags.home);
  revalidateTag(tags.trending);
  if (categoryId) revalidateTag(tags.category(categoryId));
}
