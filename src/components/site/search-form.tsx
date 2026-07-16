import { routes, type AppLocale } from "@/i18n/config";

/** Form tìm kiếm không cần JS — GET thẳng sang trang kết quả. */
export function SearchForm({
  locale,
  defaultValue,
  placeholder,
  submit,
  autoFocus,
}: {
  locale: AppLocale;
  defaultValue?: string;
  placeholder: string;
  submit: string;
  autoFocus?: boolean;
}) {
  return (
    <form action={`/${locale}/${routes.search}`} method="get" className="flex border border-rule">
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
        required
        maxLength={120}
        className="w-full bg-transparent px-3 py-2.5 text-[14px] text-ink placeholder:text-slate focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 border-l border-rule px-4 font-mono text-[11px] uppercase tracking-wider text-slate hover:bg-paper-sunk hover:text-ink"
      >
        {submit}
      </button>
    </form>
  );
}
