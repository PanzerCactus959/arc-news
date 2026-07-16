import { z } from "zod";

export const localeEnum = z.enum(["VI", "EN"]);
export const statusEnum = z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]);

const slug = z
  .string()
  .min(1, "Slug không được để trống")
  .max(90)
  .regex(/^[a-z0-9-]+$/, "Slug chỉ được chứa a-z, 0-9 và dấu gạch ngang");

export const translationSchema = z.object({
  locale: localeEnum,
  slug,
  title: z.string().min(3, "Tiêu đề tối thiểu 3 ký tự").max(200),
  excerpt: z.string().min(10, "Mô tả ngắn tối thiểu 10 ký tự").max(400),
  contentJson: z.any(),
  contentHtml: z.string().min(1, "Nội dung không được để trống"),
  seoTitle: z.string().max(70).optional().or(z.literal("")),
  seoDescription: z.string().max(170).optional().or(z.literal("")),
});

export const articleInputSchema = z
  .object({
    categoryId: z.string().uuid("Chọn một danh mục"),
    coverMediaId: z.string().uuid().nullable().optional(),
    status: statusEnum,
    isFeatured: z.boolean().default(false),
    scheduledAt: z.string().datetime().nullable().optional(),
    sourceUrl: z.string().url("Nguồn phải là URL hợp lệ").nullable().optional().or(z.literal("")),
    tagIds: z.array(z.string().uuid()).default([]),
    projectIds: z.array(z.string().uuid()).default([]),
    translations: z.array(translationSchema).min(1, "Cần ít nhất một bản dịch").max(2),
  })
  .refine((v) => v.status !== "SCHEDULED" || !!v.scheduledAt, {
    message: "Bài hẹn giờ phải có thời điểm đăng",
    path: ["scheduledAt"],
  })
  .refine(
    (v) => new Set(v.translations.map((t) => t.locale)).size === v.translations.length,
    { message: "Mỗi ngôn ngữ chỉ được có một bản dịch", path: ["translations"] }
  );

export type ArticleInput = z.infer<typeof articleInputSchema>;

export const taxonomyInputSchema = z.object({
  kind: z.enum(["category", "tag"]),
  id: z.string().uuid().optional(),
  parentId: z.string().uuid().nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  translations: z
    .array(
      z.object({
        locale: localeEnum,
        name: z.string().min(1).max(80),
        slug,
        description: z.string().max(300).optional().or(z.literal("")),
      })
    )
    .length(2, "Danh mục và thẻ cần đủ cả hai ngôn ngữ"),
});

export const projectInputSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid("Chọn một danh mục"),
  logoMediaId: z.string().uuid().nullable().optional(),
  websiteUrl: z.string().url().nullable().optional().or(z.literal("")),
  twitterUrl: z.string().url().nullable().optional().or(z.literal("")),
  docsUrl: z.string().url().nullable().optional().or(z.literal("")),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
  translations: z
    .array(
      z.object({
        locale: localeEnum,
        slug,
        name: z.string().min(1).max(80),
        tagline: z.string().min(1).max(200),
        contentHtml: z.string().default(""),
      })
    )
    .length(2),
});

export const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự"),
});

export const searchSchema = z.object({
  q: z.string().trim().min(1).max(120),
  page: z.coerce.number().int().min(1).max(100).default(1),
});
