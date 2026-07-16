"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RichEditor, type EditorValue } from "./editor";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea, FieldError } from "@/components/ui/field";
import { slugify } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Translation = {
  locale: "VI" | "EN";
  slug: string;
  title: string;
  excerpt: string;
  contentJson: unknown;
  contentHtml: string;
  seoTitle: string;
  seoDescription: string;
};

export type ArticleFormData = {
  id?: string;
  categoryId: string;
  coverMediaId: string | null;
  coverUrl?: string | null;
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  scheduledAt: string | null;
  sourceUrl: string;
  tagIds: string[];
  projectIds: string[];
  translations: Translation[];
};

type Option = { id: string; label: string };

const emptyTranslation = (locale: "VI" | "EN"): Translation => ({
  locale,
  slug: "",
  title: "",
  excerpt: "",
  contentJson: null,
  contentHtml: "",
  seoTitle: "",
  seoDescription: "",
});

export function ArticleForm({
  initial,
  categories,
  tags,
  projects,
}: {
  initial: ArticleFormData;
  categories: Option[];
  tags: Option[];
  projects: Option[];
}) {
  const router = useRouter();
  const [data, setData] = useState<ArticleFormData>(initial);
  const [tab, setTab] = useState<"VI" | "EN">("VI");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tr = data.translations.find((t) => t.locale === tab) ?? emptyTranslation(tab);
  const hasEn = data.translations.some((t) => t.locale === "EN" && t.title.trim() !== "");

  function patchTr(patch: Partial<Translation>) {
    setData((d) => {
      const exists = d.translations.some((t) => t.locale === tab);
      const next = exists
        ? d.translations.map((t) => (t.locale === tab ? { ...t, ...patch } : t))
        : [...d.translations, { ...emptyTranslation(tab), ...patch }];
      return { ...d, translations: next };
    });
  }

  function toggle(list: string[], id: string) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  async function save(status?: ArticleFormData["status"]) {
    setSaving(true);
    setError(null);

    const payload = {
      ...data,
      status: status ?? data.status,
      sourceUrl: data.sourceUrl || null,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString() : null,
      // Chỉ gửi bản dịch có nội dung thật — tránh lưu bản EN rỗng.
      translations: data.translations
        .filter((t) => t.title.trim() && t.contentHtml.trim() && t.slug.trim())
        .map((t) => ({ ...t, seoTitle: t.seoTitle || undefined, seoDescription: t.seoDescription || undefined })),
    };

    const res = await fetch(data.id ? `/api/admin/articles/${data.id}` : "/api/admin/articles", {
      method: data.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const issues = body.issues?.fieldErrors
        ? Object.entries(body.issues.fieldErrors)
            .map(([k, v]) => `${k}: ${(v as string[]).join(", ")}`)
            .join(" · ")
        : null;
      setError(issues ?? body.error ?? "Không lưu được. Kiểm tra lại các trường bắt buộc.");
      return;
    }

    const body = await res.json();
    router.push(`/admin/articles/${body.id}`);
    router.refresh();
  }

  async function remove() {
    if (!data.id) return;
    if (!window.confirm("Xoá bài này? Thao tác không hoàn tác được.")) return;
    await fetch(`/api/admin/articles/${data.id}`, { method: "DELETE" });
    router.push("/admin/articles");
    router.refresh();
  }

  async function uploadCover(file: File) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Tải ảnh bìa thất bại.");
      return;
    }
    const media = await res.json();
    setData((d) => ({ ...d, coverMediaId: media.id, coverUrl: media.url }));
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
      {/* Cột nội dung */}
      <div>
        <div className="mb-5 flex border border-rule">
          {(["VI", "EN"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setTab(l)}
              className={cn(
                "px-4 py-2 font-mono text-[11px] uppercase tracking-wider transition-colors",
                tab === l ? "bg-ink text-paper" : "text-slate hover:text-ink"
              )}
            >
              {l === "VI" ? "Tiếng Việt" : "English"}
              {l === "EN" && !hasEn && <span className="ml-2 text-[9px] opacity-60">chưa có</span>}
            </button>
          ))}
        </div>

        <div className="space-y-5">
          <div>
            <Label htmlFor="title">Tiêu đề</Label>
            <Input
              id="title"
              value={tr.title}
              onChange={(e) => {
                const title = e.target.value;
                patchTr({ title, slug: tr.slug || slugify(title) });
              }}
              placeholder={tab === "VI" ? "Arc là gì và vì sao Circle xây nó?" : "What is Arc, and why did Circle build it?"}
            />
          </div>

          <div>
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              value={tr.slug}
              onChange={(e) => patchTr({ slug: slugify(e.target.value) })}
              className="font-mono text-[13px]"
            />
            <p className="mt-1 font-mono text-[10px] text-slate">
              /{tab === "VI" ? "vi" : "en"}/bai-viet/{tr.slug || "…"}
            </p>
          </div>

          <div>
            <Label htmlFor="excerpt">Mô tả ngắn</Label>
            <Textarea
              id="excerpt"
              rows={2}
              value={tr.excerpt}
              onChange={(e) => patchTr({ excerpt: e.target.value })}
              placeholder="Một hoặc hai câu tóm tắt — cũng dùng làm mô tả SEO nếu bạn không nhập riêng."
            />
          </div>

          <div>
            <Label>Nội dung</Label>
            <RichEditor
              key={tab}
              value={tr.contentJson ?? tr.contentHtml}
              placeholder={tab === "VI" ? "Bắt đầu viết…" : "Start writing…"}
              onChange={(v: EditorValue) => patchTr({ contentJson: v.json, contentHtml: v.html })}
            />
          </div>

          <details className="border border-rule p-4">
            <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-wider text-slate">
              SEO (không bắt buộc)
            </summary>
            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="seoTitle">Tiêu đề SEO</Label>
                <Input
                  id="seoTitle"
                  value={tr.seoTitle}
                  maxLength={70}
                  onChange={(e) => patchTr({ seoTitle: e.target.value })}
                  placeholder={tr.title}
                />
                <p className="mt-1 font-mono text-[10px] text-slate">{tr.seoTitle.length}/70</p>
              </div>
              <div>
                <Label htmlFor="seoDesc">Mô tả SEO</Label>
                <Textarea
                  id="seoDesc"
                  rows={2}
                  maxLength={170}
                  value={tr.seoDescription}
                  onChange={(e) => patchTr({ seoDescription: e.target.value })}
                  placeholder={tr.excerpt}
                />
                <p className="mt-1 font-mono text-[10px] text-slate">{tr.seoDescription.length}/170</p>
              </div>
            </div>
          </details>
        </div>
      </div>

      {/* Cột thiết lập */}
      <aside className="space-y-6">
        <div className="border border-rule p-4">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-slate">Đăng bài</p>

          <Label htmlFor="status">Trạng thái</Label>
          <Select
            id="status"
            value={data.status}
            onChange={(e) => setData({ ...data, status: e.target.value as ArticleFormData["status"] })}
          >
            <option value="DRAFT">Bản nháp</option>
            <option value="SCHEDULED">Hẹn giờ</option>
            <option value="PUBLISHED">Đã đăng</option>
            <option value="ARCHIVED">Lưu trữ</option>
          </Select>

          {data.status === "SCHEDULED" && (
            <div className="mt-3">
              <Label htmlFor="scheduledAt">Đăng lúc</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={data.scheduledAt ?? ""}
                onChange={(e) => setData({ ...data, scheduledAt: e.target.value || null })}
              />
              <p className="mt-1 text-[11px] leading-snug text-slate">
                Cron chạy mỗi 5 phút, nên bài có thể lên trễ tối đa 5 phút.
              </p>
            </div>
          )}

          <label className="mt-4 flex cursor-pointer items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={data.isFeatured}
              onChange={(e) => setData({ ...data, isFeatured: e.target.checked })}
            />
            Đưa vào mục nổi bật
          </label>

          {error && <FieldError>{error}</FieldError>}

          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={() => save()} disabled={saving}>
              {saving ? "Đang lưu…" : "Lưu"}
            </Button>
            {data.status !== "PUBLISHED" && (
              <Button variant="outline" onClick={() => save("PUBLISHED")} disabled={saving}>
                Lưu và đăng ngay
              </Button>
            )}
            {data.id && (
              <Button variant="danger" onClick={remove} disabled={saving}>
                Xoá bài
              </Button>
            )}
          </div>
        </div>

        <div className="border border-rule p-4">
          <Label htmlFor="category">Danh mục</Label>
          <Select
            id="category"
            value={data.categoryId}
            onChange={(e) => setData({ ...data, categoryId: e.target.value })}
          >
            <option value="">— Chọn —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>

          <div className="mt-4">
            <Label htmlFor="sourceUrl">Nguồn tham khảo</Label>
            <Input
              id="sourceUrl"
              type="url"
              value={data.sourceUrl}
              onChange={(e) => setData({ ...data, sourceUrl: e.target.value })}
              placeholder="https://docs.arc.io/…"
            />
            <p className="mt-1 text-[11px] leading-snug text-slate">
              Ghi nguồn nếu bài dựa trên tài liệu của người khác.
            </p>
          </div>
        </div>

        <div className="border border-rule p-4">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-slate">Ảnh bìa</p>
          {data.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.coverUrl} alt="" className="mb-3 w-full border border-rule" />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])}
            className="w-full text-[12px] text-slate file:mr-3 file:border file:border-rule file:bg-transparent file:px-2 file:py-1 file:font-mono file:text-[11px] file:text-ink"
          />
          {data.coverMediaId && (
            <button
              type="button"
              onClick={() => setData({ ...data, coverMediaId: null, coverUrl: null })}
              className="mt-2 font-mono text-[10px] uppercase tracking-wider text-slate hover:text-ink"
            >
              Gỡ ảnh bìa
            </button>
          )}
        </div>

        <div className="border border-rule p-4">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-slate">Thẻ</p>
          <div className="flex flex-wrap gap-1.5">
            {tags.length === 0 && <p className="text-[12px] text-slate">Chưa có thẻ nào. Tạo ở mục Danh mục & thẻ.</p>}
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setData({ ...data, tagIds: toggle(data.tagIds, t.id) })}
                className={cn(
                  "border px-2 py-1 font-mono text-[10px] transition-colors",
                  data.tagIds.includes(t.id)
                    ? "border-signal bg-signal-soft text-signal"
                    : "border-rule text-slate hover:text-ink"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-rule p-4">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-slate">Dự án được nhắc tới</p>
          <div className="flex flex-wrap gap-1.5">
            {projects.length === 0 && <p className="text-[12px] text-slate">Chưa có dự án nào.</p>}
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setData({ ...data, projectIds: toggle(data.projectIds, p.id) })}
                className={cn(
                  "border px-2 py-1 font-mono text-[10px] transition-colors",
                  data.projectIds.includes(p.id)
                    ? "border-signal bg-signal-soft text-signal"
                    : "border-rule text-slate hover:text-ink"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-snug text-slate">
            Chọn dự án để bài này xuất hiện trong trang dự án và tính vào bảng xếp hạng.
          </p>
        </div>
      </aside>
    </div>
  );
}
