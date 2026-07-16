"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, FieldError } from "@/components/ui/field";
import { slugify, cn } from "@/lib/utils";

type Row = {
  id: string;
  parentId?: string | null;
  sortOrder?: number;
  translations: { locale: string; name: string; slug: string; description?: string | null }[];
};

type Kind = "category" | "tag";

const blank = (kind: Kind) => ({
  id: undefined as string | undefined,
  parentId: null as string | null,
  sortOrder: 0,
  vi: { name: "", slug: "", description: "" },
  en: { name: "", slug: "", description: "" },
  kind,
});

export function TaxonomyManager({ categories, tags }: { categories: Row[]; tags: Row[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("category");
  const [form, setForm] = useState(blank("category"));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = kind === "category" ? categories : tags;
  const roots = categories.filter((c) => !c.parentId);
  const nameOf = (r: Row, locale: string) => r.translations.find((t) => t.locale === locale)?.name ?? "—";

  function edit(row: Row) {
    const vi = row.translations.find((t) => t.locale === "VI");
    const en = row.translations.find((t) => t.locale === "EN");
    setForm({
      id: row.id,
      parentId: row.parentId ?? null,
      sortOrder: row.sortOrder ?? 0,
      vi: { name: vi?.name ?? "", slug: vi?.slug ?? "", description: vi?.description ?? "" },
      en: { name: en?.name ?? "", slug: en?.slug ?? "", description: en?.description ?? "" },
      kind,
    });
    setError(null);
  }

  async function save() {
    setBusy(true);
    setError(null);

    const payload = {
      kind,
      id: form.id,
      parentId: kind === "category" ? form.parentId : undefined,
      sortOrder: form.sortOrder,
      translations: [
        { locale: "VI", name: form.vi.name, slug: form.vi.slug, description: form.vi.description },
        { locale: "EN", name: form.en.name, slug: form.en.slug, description: form.en.description },
      ],
    };

    const res = await fetch("/api/admin/taxonomy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Không lưu được.");
      return;
    }
    setForm(blank(kind));
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm("Xoá mục này?")) return;
    const res = await fetch(`/api/admin/taxonomy?kind=${kind}&id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Không xoá được.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="mb-5 flex border border-rule">
          {(["category", "tag"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKind(k);
                setForm(blank(k));
              }}
              className={cn(
                "px-4 py-2 font-mono text-[11px] uppercase tracking-wider",
                kind === k ? "bg-ink text-paper" : "text-slate hover:text-ink"
              )}
            >
              {k === "category" ? "Danh mục" : "Thẻ"}
            </button>
          ))}
        </div>

        {rows.length === 0 ? (
          <p className="border-t border-rule py-12 text-[14px] text-slate">Chưa có mục nào.</p>
        ) : (
          <div>
            {rows.map((row) => (
              <div key={row.id} className="ledger-row !grid-cols-[1fr_auto] items-center">
                <div>
                  <p className={cn("text-[15px]", row.parentId && "pl-5 text-slate")}>
                    {row.parentId && <span className="mr-2 font-mono text-[11px]">└</span>}
                    {nameOf(row, "VI")}
                    <span className="ml-2 text-[13px] text-slate">{nameOf(row, "EN")}</span>
                  </p>
                  <p className="ledger-meta mt-1">
                    <span>{row.translations.find((t) => t.locale === "VI")?.slug}</span>
                    <span>{row.translations.find((t) => t.locale === "EN")?.slug}</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => edit(row)}>
                    Sửa
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(row.id)}>
                    Xoá
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <aside className="h-fit border border-rule p-4">
        <p className="mb-4 font-mono text-[11px] uppercase tracking-wider text-slate">
          {form.id ? "Sửa" : "Thêm"} {kind === "category" ? "danh mục" : "thẻ"}
        </p>

        {kind === "category" && (
          <div className="mb-4">
            <Label htmlFor="parent">Thuộc danh mục cha</Label>
            <Select
              id="parent"
              value={form.parentId ?? ""}
              onChange={(e) => setForm({ ...form, parentId: e.target.value || null })}
            >
              <option value="">— Là danh mục gốc —</option>
              {roots
                .filter((r) => r.id !== form.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {nameOf(r, "VI")}
                  </option>
                ))}
            </Select>
          </div>
        )}

        {(["vi", "en"] as const).map((l) => (
          <div key={l} className="mb-4 border-t border-rule pt-4 first-of-type:border-0 first-of-type:pt-0">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-signal">
              {l === "vi" ? "Tiếng Việt" : "English"}
            </p>
            <Label htmlFor={`${l}-name`}>Tên</Label>
            <Input
              id={`${l}-name`}
              value={form[l].name}
              onChange={(e) =>
                setForm({
                  ...form,
                  [l]: { ...form[l], name: e.target.value, slug: form[l].slug || slugify(e.target.value) },
                })
              }
            />
            <div className="mt-2">
              <Label htmlFor={`${l}-slug`}>Slug</Label>
              <Input
                id={`${l}-slug`}
                value={form[l].slug}
                onChange={(e) => setForm({ ...form, [l]: { ...form[l], slug: slugify(e.target.value) } })}
                className="font-mono text-[13px]"
              />
            </div>
            {kind === "category" && (
              <div className="mt-2">
                <Label htmlFor={`${l}-desc`}>Mô tả</Label>
                <Input
                  id={`${l}-desc`}
                  value={form[l].description}
                  onChange={(e) => setForm({ ...form, [l]: { ...form[l], description: e.target.value } })}
                />
              </div>
            )}
          </div>
        ))}

        {kind === "category" && (
          <div className="mb-4">
            <Label htmlFor="order">Thứ tự hiển thị</Label>
            <Input
              id="order"
              type="number"
              min={0}
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
            />
          </div>
        )}

        {error && <FieldError>{error}</FieldError>}

        <div className="mt-4 flex gap-2">
          <Button onClick={save} disabled={busy} className="flex-1">
            {busy ? "Đang lưu…" : "Lưu"}
          </Button>
          {form.id && (
            <Button variant="outline" onClick={() => setForm(blank(kind))}>
              Huỷ
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
