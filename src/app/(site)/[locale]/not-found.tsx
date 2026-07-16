import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-28 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">404</p>
      <h1 className="mt-4 text-[30px] font-medium tracking-[-0.02em]">Không tìm thấy trang / Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-[15px] text-slate">
        Đường dẫn này không tồn tại hoặc bài viết đã bị gỡ. This URL doesn&apos;t exist, or the article was taken down.
      </p>
      <Link
        href="/vi"
        className="mt-8 inline-block border border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-slate hover:border-signal hover:text-signal"
      >
        ← Về trang chủ / Back home
      </Link>
    </div>
  );
}
