"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, FieldError } from "@/components/ui/field";
import { slugify } from "@/lib/utils";
import { formatLedgerDate } from "@/lib/utils";

type Row = {
  id: string;
  categoryId: string;
  websiteUrl: string | null;
  twitterUrl: string | null;
  docsUrl: string | null;
  isFeatured: boolean;
  sortOrder: number;
  lastVerifiedAt: Date | null;
  translations: { locale: string; slug: string; name: string; tagline: string }[];
};

const blank = () => ({
  id: undefined as string | undefined,
  categoryId: "",
  websiteUrl: "",
  twitterUrl: "",
  docsUrl: "",
  isFeatured: false,
  sortOrder: 0,
  vi: { name: "", slug: "", tagline: "" },
  en: { name: "", slug: "", tagline: "" },
});

export function ProjectManager({
  projects,
  categories,
}: {
  projects: Row[];
  categories: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(blank());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function edit(p: Row) {
    const vi = p.translations.find((t) => t.locale === "VI");
    const en = p.translations.find((t) => t.locale === "EN");
    setForm({
      id: p.id,
      categoryId: p.categoryId,
      websiteUrl: p.websiteUrl ?? "",
      twitterUrl: p.twitterUrl ?? "",
      docsUrl: p.docsUrl ?? "",
      isFeatured: p.isFeatured,
      sortOrder: p.sortOrder,
      vi: { name: vi?.name ?? "", slug: vi?.slug ?? "", tagline: vi?.tagline ?? "" },
      en: { name: en?.name ?? "", slug: en?.slug ?? "", tagline: en?.tagline ?? "" },
    });
    setError(null);
  }

  async function save() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: form.id,
        categoryId: form.categoryId,
        websiteUrl: form.websiteUrl,
        twitterUrl: form.twitterUrl,
        docsUrl: form.docsUrl,
        isFeatured: form.isFeatured,
        sortOrder: form.sortOrder,
        translations: [
          { locale: "VI", ...form.vi, contentHtml: "" },
          { locale: "EN", ...form.en, contentHtml: "" },
        ],
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Không lưu được dự án.");
      return;
    }
    setForm(blank());
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm("Xoá dự án này?")) return;
    await fetch(`/api/admin/projects?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div>
        {projects.length === 0 ? (
          <p className="border-t border-rule py-12 text-[14px] text-slate">
            Chưa có dự án nào. Thêm dự án đầu tiên ở khung bên phải.
          </p>
        ) : (
          projects.map((p) => {
            const vi = p.translations.find((t) => t.locale === "VI");
            return (
              <div key={p.id} className="ledger-row !grid-cols-[1fr_auto] items-center">
                <div>
                  <p className="text-[15px] font-medium">
                    {vi?.name ?? "—"}
                    {p.isFeatured && <span className="ml-2 font-mono text-[10px] text-signal">nổi bật</span>}
                  </p>
                  <p className="mt-0.5 text-[13px] text-slate">{vi?.tagline}</p>
                  <p className="ledger-meta mt-1.5">
                    <span>{vi?.slug}</span>
                    {p.lastVerifiedAt && <span>kiểm tra {formatLedgerDate(p.lastVerifiedAt)}</span>}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => edit(p)}>
                    Sửa
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p.id)}>
                    Xoá
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <aside className="h-fit border border-rule p-4">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-wider text-slate">
          {form.id ? "Sửa dự án" : "Thêm dự án"}
        </p>

        <Label htmlFor="cat">Danh mục</Label>
        <Select id="cat" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          <option value="">— Chọn —</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>

        {(["vi", "en"] as const).map((l) => (
          <div key={l} className="mt-4 border-t border-rule pt-4">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-signal">
              {l === "vi" ? "Tiếng Việt" : "English"}
            </p>
            <Label htmlFor={`${l}-pname`}>Tên</Label>
            <Input
              id={`${l}-pname`}
              value={form[l].name}
              onChange={(e) =>
                setForm({ ...form, [l]: { ...form[l], name: e.target.value, slug: form[l].slug || slugify(e.target.value) } })
              }
            />
            <div className="mt-2">
              <Label htmlFor={`${l}-pslug`}>Slug</Label>
              <Input
                id={`${l}-pslug`}
                value={form[l].slug}
                onChange={(e) => setForm({ ...form, [l]: { ...form[l], slug: slugify(e.target.value) } })}
                className="font-mono text-[13px]"
              />
            </div>
            <div className="mt-2">
              <Label htmlFor={`${l}-ptag`}>Mô tả một dòng</Label>
              <Input
                id={`${l}-ptag`}
                value={form[l].tagline}
                onChange={(e) => setForm({ ...form, [l]: { ...form[l], tagline: e.target.value } })}
              />
            </div>
          </div>
        ))}

        <div className="mt-4 space-y-2 border-t border-rule pt-4">
          <div>
            <Label htmlFor="web">Website</Label>
            <Input id="web" type="url" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="tw">X / Twitter</Label>
            <Input id="tw" type="url" value={form.twitterUrl} onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="docs">Tài liệu</Label>
            <Input id="docs" type="url" value={form.docsUrl} onChange={(e) => setForm({ ...form, docsUrl: e.target.value })} />
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
          Ghim lên đầu danh bạ
        </label>

        {error && <FieldError>{error}</FieldError>}

        <div className="mt-4 flex gap-2">
          <Button onClick={save} disabled={busy} className="flex-1">
            {busy ? "Đang lưu…" : "Lưu"}
          </Button>
          {form.id && (
            <Button variant="outline" onClick={() => setForm(blank())}>
              Huỷ
            </Button>
          )}
        </div>
        <p className="mt-3 text-[11px] leading-snug text-slate">
          Mỗi lần lưu sẽ cập nhật mốc “kiểm tra lần cuối”. Arc còn đang ở testnet nên dữ liệu dự án đổi nhanh.
        </p>
      </aside>
    </div>
  );
}
