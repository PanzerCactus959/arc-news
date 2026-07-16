# ARC News

Trang tin song ngữ (Việt/Anh) về hệ sinh thái **Arc** — Layer-1 của Circle dành cho tài chính stablecoin.

Một người viết, nhiều người đọc. Không có đăng ký người dùng, không có bình luận, không có bài gửi từ cộng đồng. Chỉ có: bạn viết, người ta đọc.

---

## Có gì

**Công khai**
- Trang chủ dạng sổ cái: bài nổi bật, mới nhất, đang được đọc (7 ngày), xem nhiều
- Trang bài viết: tác giả, ngày, thời lượng đọc, mục lục tự động, thẻ, bài liên quan, dự án được nhắc tới
- Danh mục (cây 2 cấp) và thẻ
- Tìm kiếm toàn văn theo tiêu đề + nội dung (Postgres full-text)
- ARC Ecosystem Directory + trang chi tiết dự án + bảng "được nhắc nhiều nhất"
- ARC Timeline
- RSS riêng cho từng ngôn ngữ, sitemap, robots, JSON-LD, OpenGraph, hreflang
- Dark / Light / Auto, responsive

**Quản trị** (`/admin`, chỉ một tài khoản)
- Tổng quan số liệu
- Viết bài bằng trình soạn thảo WYSIWYG (Tiptap), song ngữ trên cùng một màn hình
- Nháp → Hẹn giờ → Đăng → Lưu trữ
- Quản lý danh mục, thẻ, dự án
- Upload ảnh lên Cloudinary

## Stack

| Lớp | Chọn | Vì sao |
|---|---|---|
| Framework | Next.js 15 App Router, React 19 | RSC + ISR + tag-based revalidate |
| Ngôn ngữ | TypeScript strict | |
| CSS | Tailwind v4 | không config file, biến CSS |
| DB | PostgreSQL (Supabase) + Prisma | full-text search có sẵn |
| Auth | NextAuth v5, Credentials + JWT | một admin, không cần bảng session |
| Editor | Tiptap | JSON là nguồn chuẩn, HTML sanitize ở server |
| Ảnh | Cloudinary | |
| Analytics | Vercel Analytics | nhẹ, không cookie banner |
| Deploy | Vercel + Vercel Cron | |

**Đã cố tình bỏ:** Framer Motion (hại LCP), Google Analytics (nặng), Docker (thừa với Vercel), Edge Runtime cho API (Prisma không hợp).

## Kiến trúc

```
Trình duyệt
   ↓
Edge middleware      → detect locale, chặn /admin
   ↓
Next.js App
   ├── trang public   → ISR + cache CDN, revalidate theo tag
   ├── route handlers → search, RSS, sitemap, views, cron
   └── admin          → dynamic, kiểm tra session mỗi request
   ↓
PostgreSQL (Supabase) + Cloudinary
```

Quy tắc bất di bất dịch: **component không bao giờ import Prisma trực tiếp.** Mọi truy cập DB đi qua `src/lib/db/*`.

## Cấu trúc thư mục

```
prisma/
  schema.prisma          ERD
  sql/search.sql         tsvector + GIN (Prisma không tạo được)
  seed.ts                admin, danh mục, dự án, 3 bài mẫu
scripts/
  apply-search.mjs       chạy search.sql
src/
  auth.ts                NextAuth
  middleware.ts          locale + bảo vệ admin
  i18n/                  config, từ điển VI/EN
  lib/
    db/                  repository — nơi DUY NHẤT được đụng Prisma
    schemas.ts           Zod, dùng chung form + API
    sanitize.ts          DOMPurify server-side
    toc.ts, seo.ts, revalidate.ts, cloudinary.ts
  components/
    site/                header, footer, ledger-list, toc, …
    admin/               shell, editor, article-form, …
    ui/                  button, field
  app/
    (site)/[locale]/     trang công khai
    (admin)/admin/       trang quản trị
    api/                 route handlers
    sitemap.ts, robots.ts
```

Hai route group `(site)` và `(admin)` có root layout riêng — nhờ vậy `<html lang>` đổi theo locale mà admin vẫn độc lập.

## Bắt đầu

- Lần đầu cài: đọc **[INSTALL.md](./INSTALL.md)**
- Đã có sẵn Node + Postgres: đọc **[QUICK_START.md](./QUICK_START.md)**
- Đưa lên mạng: đọc **[DEPLOY.md](./DEPLOY.md)**
- Gặp lỗi: đọc **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)**

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | chạy local, cổng 3000 |
| `npm run setup` | generate + db push + search.sql + seed (chạy 1 lần) |
| `npm run db:studio` | mở giao diện xem DB |
| `npm run db:search` | áp dụng lại tsvector + index |
| `npm run typecheck` | kiểm tra kiểu |
| `npm run build` | build production |

## Ghi chú nội dung

Arc đang ở **public testnet**, mainnet chưa ra mắt. Dữ liệu dự án đổi nhanh — mỗi dự án có mốc `lastVerifiedAt`, hãy review định kỳ.

Tự viết bài, đừng copy. Nếu bài dựa trên nguồn khác, điền `sourceUrl` — trường đó có sẵn trong form.
