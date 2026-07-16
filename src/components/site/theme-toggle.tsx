"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

function apply(theme: Theme) {
  const resolved =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.classList.toggle("dark", resolved === "dark");
}

export function ThemeToggle({ labels }: { labels: { light: string; dark: string; system: string; theme: string } }) {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as Theme | null) ?? "system";
    setTheme(saved);
    apply(saved);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if ((localStorage.getItem("theme") as Theme | null) === "system") apply("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function pick(next: Theme) {
    setTheme(next);
    localStorage.setItem("theme", next);
    apply(next);
  }

  const order: Theme[] = ["light", "dark", "system"];

  return (
    <div
      role="group"
      aria-label={labels.theme}
      className="flex border border-rule font-mono text-[10px] uppercase tracking-wider"
    >
      {order.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => pick(t)}
          aria-pressed={theme === t}
          className={
            "px-2 py-1 transition-colors " +
            (theme === t ? "bg-ink text-paper" : "text-slate hover:text-ink")
          }
        >
          {t === "light" ? labels.light : t === "dark" ? labels.dark : labels.system}
        </button>
      ))}
    </div>
  );
}

/** Chạy trước khi trang vẽ, để không bị nháy trắng khi đang ở dark mode. */
export const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('theme') || 'system';
    var d = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', d ? 'dark' : 'light');
    if (d) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;
