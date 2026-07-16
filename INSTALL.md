# Cài đặt từ đầu

Hướng dẫn này giả định bạn chưa cài gì. Làm theo đúng thứ tự.

---

## 1. Cài Node.js

Cần **Node 20 trở lên** (khuyên dùng 22).

**Windows / macOS:** tải bản LTS tại <https://nodejs.org>, chạy file cài, bấm Next đến hết.

**Ubuntu / Debian:**
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Kiểm tra:
```bash
node -v     # phải ra v20.x hoặc v22.x
npm -v
```

Nếu `node` báo "command not found", đóng terminal và mở lại.

## 2. Cài Git

**Windows:** <https://git-scm.com/download/win>
**macOS:** `xcode-select --install`
**Ubuntu:** `sudo apt install git`

```bash
git --version
```

## 3. Lấy mã nguồn

Nếu bạn nhận project dạng file zip: giải nén ra một thư mục, rồi:
```bash
cd arc-news
git init
git add .
git commit -m "khoi tao du an"
```

Nếu đã có repo trên GitHub:
```bash
git clone https://github.com/<tài-khoản>/arc-news.git
cd arc-news
```

## 4. Cài dependency

```bash
npm install
```

Mất 1–3 phút. Nếu lỗi mạng, thử `npm install --registry=https://registry.npmjs.org`.

## 5. Tạo file .env

```bash
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Sinh khoá bí mật:
```bash
openssl rand -base64 32
```
Windows không có `openssl`? Dùng:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Dán kết quả vào `AUTH_SECRET` trong `.env`.

## 6. Kết nối PostgreSQL

Chọn **một trong hai**.

### Cách A — Supabase (khuyên dùng, miễn phí, dùng luôn cho production)

1. Vào <https://supabase.com>, đăng ký, tạo project mới.
2. Đặt mật khẩu database — **lưu lại ngay**, Supabase không cho xem lại.
3. Chọn region gần nhất: `Southeast Asia (Singapore)`.
4. Đợi ~2 phút cho project khởi tạo.
5. Vào **Project Settings → Database → Connection string**.
6. Lấy hai chuỗi:
   - **Transaction pooler** (cổng `6543`) → dán vào `DATABASE_URL`, thêm `?pgbouncer=true&connection_limit=1` vào cuối.
   - **Session / Direct** (cổng `5432`) → dán vào `DIRECT_URL`.
7. Thay `[YOUR-PASSWORD]` trong cả hai bằng mật khẩu ở bước 2.

Vì sao hai URL? Prisma cần kết nối trực tiếp để tạo bảng, nhưng app chạy trên serverless thì phải qua pooler nếu không sẽ cạn kiệt connection.

### Cách B — PostgreSQL trên máy

```bash
# macOS
brew install postgresql@16 && brew services start postgresql@16
createdb arcnews

# Ubuntu
sudo apt install postgresql
sudo -u postgres createuser -s $USER
createdb arcnews
```

Windows: tải installer tại <https://www.postgresql.org/download/windows/>.

Trong `.env`, cả hai dòng giống nhau:
```env
DATABASE_URL="postgresql://localhost:5432/arcnews"
DIRECT_URL="postgresql://localhost:5432/arcnews"
```

## 7. Tạo bảng (Prisma)

```bash
npx prisma generate       # sinh code truy vấn từ schema
npx prisma db push        # tạo bảng trong database
```

Ra `Your database is now in sync with your Prisma schema` là xong.

Nếu muốn dùng migration có version (khuyên dùng khi đã lên production):
```bash
npx prisma migrate dev --name init
```

## 8. Bật full-text search

Prisma không tạo được cột `tsvector`, nên bước này chạy SQL riêng:

```bash
npm run db:search
```

Ra `Đã áp dụng full-text search` là xong. **Bỏ bước này thì trang tìm kiếm sẽ lỗi.**

## 9. Seed dữ liệu

```bash
npm run db:seed
```

Tạo: 1 tài khoản admin, 3 danh mục cha + 10 con, 5 thẻ, 7 dự án, 3 bài viết mẫu song ngữ, 3 sự kiện timeline.

## 10. Chạy local

```bash
npm run dev
```

Mở <http://localhost:3000>.

---

## Kiểm tra toàn bộ chức năng

Đi qua từng mục, tick khi xong:

- [ ] `/` tự chuyển sang `/vi`
- [ ] Trang chủ hiện 3 bài mẫu ở mục "Mới nhất"
- [ ] Bấm nút `EN` trên header → sang `/en`, nội dung đổi sang tiếng Anh
- [ ] Bấm vào một bài → trang bài viết hiện mục lục bên trái
- [ ] Trên trang bài viết, bấm `EN` → sang đúng bài đó bản tiếng Anh (slug khác, nội dung tương ứng)
- [ ] Gõ "stablecoin" vào ô tìm kiếm → ra kết quả
- [ ] `/vi/du-an` hiện danh bạ dự án, gom theo nhóm
- [ ] `/vi/timeline` hiện 3 sự kiện
- [ ] Nút Sáng/Tối/Hệ thống đổi giao diện, F5 vẫn giữ nguyên
- [ ] `/vi/rss.xml` trả về XML
- [ ] `/sitemap.xml` trả về danh sách URL
- [ ] `/admin` chuyển sang trang đăng nhập
- [ ] Đăng nhập được bằng `ADMIN_EMAIL` / `ADMIN_PASSWORD`
- [ ] `/admin/articles/new` → viết một bài nháp, lưu được
- [ ] Đổi trạng thái sang "Đã đăng" → bài xuất hiện ở trang chủ
- [ ] Upload ảnh bìa (cần Cloudinary — xem dưới)

Có mục nào không tick được, mở [TROUBLESHOOTING.md](./TROUBLESHOOTING.md).

---

## Cấu hình dịch vụ ngoài

### Cloudinary

Cần cho upload ảnh. Miễn phí 25 GB.

1. Đăng ký tại <https://cloudinary.com>.
2. Vào **Dashboard**, mục **Product Environment Credentials**.
3. Copy ba giá trị vào `.env`:
   ```env
   CLOUDINARY_CLOUD_NAME="..."
   CLOUDINARY_API_KEY="..."
   CLOUDINARY_API_SECRET="..."
   ```
4. Restart `npm run dev`.
5. Thử upload ảnh bìa trong `/admin/articles/new`.

Ảnh vào folder `arc-news/` trên Cloudinary. Giới hạn 8 MB/ảnh, chỉ nhận JPEG/PNG/WebP/AVIF/GIF.

### Google Search Console

Làm **sau khi** đã deploy và có domain.

1. Vào <https://search.google.com/search-console>.
2. **Add property** → chọn **URL prefix** → nhập `https://tên-miền-của-bạn`.
3. Xác minh bằng **HTML tag**: copy nội dung `content="..."`.
4. Thêm vào `src/app/(site)/[locale]/layout.tsx`, trong `export const metadata`:
   ```ts
   verification: { google: "mã-vừa-copy" },
   ```
5. Deploy lại, rồi bấm **Verify**.
6. Vào **Sitemaps**, nộp `sitemap.xml`.
7. Vào **Settings → International Targeting** để kiểm tra hreflang giữa VI và EN có được nhận đúng không.

### Google Analytics (nếu vẫn muốn)

Project này dùng Vercel Analytics — nhẹ hơn, không cần cookie banner, đã bật sẵn. Nếu bạn vẫn cần GA4:

1. Tạo property tại <https://analytics.google.com>, lấy mã `G-XXXXXXX`.
2. `npm install @next/third-parties`
3. Trong `src/app/(site)/[locale]/layout.tsx`:
   ```tsx
   import { GoogleAnalytics } from "@next/third-parties/google";
   // ... cuối <body>:
   <GoogleAnalytics gaId="G-XXXXXXX" />
   ```
4. Thêm `https://www.googletagmanager.com` vào `script-src` và `connect-src` trong CSP ở `next.config.ts` — **quên bước này thì GA bị CSP chặn im lặng.**

Cân nhắc: GA4 sẽ kéo Lighthouse xuống khoảng 4–8 điểm và bạn sẽ cần banner cookie ở EU.

### Google OAuth

Project này cố tình **không dùng**. Chỉ có một admin là bạn, Credentials + JWT là đủ và ít bộ phận chuyển động hơn. Nếu sau này cần nhiều tác giả, thêm provider Google vào `src/auth.ts` và một cột `role` cho `User`.
