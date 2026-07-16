"use client";

import { useCallback } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { cn } from "@/lib/utils";

export type EditorValue = { json: unknown; html: string };

const buttons = (editor: Editor) => [
  { label: "B", title: "Đậm", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
  { label: "I", title: "Nghiêng", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
  { label: "H2", title: "Tiêu đề mục", active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "H3", title: "Tiêu đề phụ", active: editor.isActive("heading", { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: "“ ”", title: "Trích dẫn", active: editor.isActive("blockquote"), run: () => editor.chain().focus().toggleBlockquote().run() },
  { label: "•", title: "Danh sách", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
  { label: "1.", title: "Danh sách số", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
  { label: "</>", title: "Khối mã", active: editor.isActive("codeBlock"), run: () => editor.chain().focus().toggleCodeBlock().run() },
  { label: "—", title: "Đường kẻ", active: false, run: () => editor.chain().focus().setHorizontalRule().run() },
];

export function RichEditor({
  value,
  onChange,
  placeholder,
}: {
  value: unknown;
  onChange: (v: EditorValue) => void;
  placeholder: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] } }),
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      Placeholder.configure({ placeholder }),
    ],
    content: (value as never) ?? "",
    editorProps: { attributes: { class: "prose-arc tiptap px-4 py-4" } },
    onUpdate: ({ editor }) => onChange({ json: editor.getJSON(), html: editor.getHTML() }),
  });

  const addLink = useCallback(() => {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Dán đường dẫn (để trống để gỡ liên kết)", previous ?? "https://");
    if (url === null) return;
    if (url === "") return void editor.chain().focus().unsetLink().run();
    editor.chain().focus().setLink({ href: url }).run();
  }, [editor]);

  const addImage = useCallback(async () => {
    if (!editor) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        window.alert(body.error ?? "Tải ảnh thất bại.");
        return;
      }
      const media = await res.json();
      editor.chain().focus().setImage({ src: media.url, alt: media.alt ?? "" }).run();
    };
    input.click();
  }, [editor]);

  if (!editor) {
    return <div className="border border-rule px-4 py-4 text-[13px] text-slate">Đang tải trình soạn thảo…</div>;
  }

  return (
    <div className="border border-rule">
      <div className="flex flex-wrap items-center gap-1 border-b border-rule bg-paper-sunk px-2 py-1.5">
        {buttons(editor).map((b) => (
          <button
            key={b.label}
            type="button"
            title={b.title}
            aria-label={b.title}
            aria-pressed={b.active}
            onClick={b.run}
            className={cn(
              "min-w-[30px] px-2 py-1 font-mono text-[11px] transition-colors",
              b.active ? "bg-ink text-paper" : "text-slate hover:bg-paper hover:text-ink"
            )}
          >
            {b.label}
          </button>
        ))}
        <span className="mx-1 h-4 w-px bg-rule" />
        <button
          type="button"
          onClick={addLink}
          className="px-2 py-1 font-mono text-[11px] text-slate hover:bg-paper hover:text-ink"
        >
          Liên kết
        </button>
        <button
          type="button"
          onClick={addImage}
          className="px-2 py-1 font-mono text-[11px] text-slate hover:bg-paper hover:text-ink"
        >
          Ảnh
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
