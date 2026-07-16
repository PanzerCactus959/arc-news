# Xử lý lỗi

Tìm thông báo lỗi của bạn ở dưới. Mỗi mục: **nguyên nhân → cách sửa**.

---

## Lúc cài đặt

### `Cannot find module '@prisma/client'` hoặc `@prisma/client did not initialize yet`

Prisma Client là code được sinh ra, không có sẵn trong `node_modules`.

```bash
npx prisma generate
```

Nếu vẫn lỗi sau khi đổi `schema.prisma`, xoá cache:
```bash
rm -rf node_modules/.prisma && npx prisma generate
```

### `Error: P1001: Can't reach database server`

App không kết nối được tới Postgres. Lần lượt:

1. `.env` có tồn tại không? (`.env.example` không được đọc)
2. Postgres đang chạy chưa? Local: `pg_isready`. Supabase: mở dashboard xem project có bị pause không.
3. Test chuỗi kết nối trực tiếp:
   ```bash
   psql "$DIRECT_URL" -c "select 1"
   ```
4. Mật khẩu có ký tự đặc biệt (`@`, `#`, `/`)? Phải URL-encode. `p@ss` → `p%40ss`.

### `Error: P1000: Authentication failed`

Sai mật khẩu. Trên Supabase: **Settings → Database → Reset database password**, rồi cập nhật cả `DATABASE_URL` và `DIRECT_URL`.

### `npm run db:search` báo `Thiếu DIRECT_URL`

Script đọc `.env` bằng `dotenv`. Kiểm tra file tên đúng là `.env` (không phải `.env.txt` — Windows hay giấu đuôi mở rộng).

### `prisma db push` treo ở `Applying...`

Đang trỏ vào chuỗi pooler (cổng 6543). Prisma cần kết nối trực tiếp. `DIRECT_URL` phải là cổng **5432**.

---

## Lúc chạy

### Trang tìm kiếm lỗi: `column "searchVector" does not exist`

Bạn quên bước full-text search.
```bash
npm run db:search
```

### Tìm kiếm không ra kết quả dù bài viết tồn tại

- Chỉ bài có `status = PUBLISHED` và `publishedAt <= now()` mới được index. Bài nháp không tìm thấy — đúng thiết kế.
- Cột `searchVector` là generated, tự cập nhật khi ghi. Nhưng nếu bạn thêm cột **sau khi** đã có dữ liệu, Postgres đã tính cho hàng cũ rồi — không sao. Nếu nghi ngờ, ép tính lại:
  ```sql
  UPDATE article_translations SET "title" = "title";
  ```
- Tìm tiếng Việt dùng config `simple` — không có stemming. Gõ "stablecoin" ra kết quả, gõ "stablecoins" thì không. Đây là đánh đổi có chủ ý.

### Ảnh không hiện, console báo lỗi `next/image`

Hostname chưa được cho phép. `next.config.ts` mới chỉ mở `res.cloudinary.com`. Dùng nguồn ảnh khác thì thêm vào `images.remotePatterns` rồi restart dev server.

### Upload ảnh trả về 502 "Cloudinary từ chối tệp này"

1. Ba biến `CLOUDINARY_*` đã điền đủ chưa?
2. Đã restart `npm run dev` sau khi sửa `.env` chưa? Next.js chỉ đọc `.env` lúc khởi động.
3. Ảnh có quá 8 MB không?
4. Xem log terminal — Cloudinary trả về lý do cụ thể ở đó.

### Đăng nhập admin: nhập đúng mật khẩu vẫn báo sai

- Đã chạy `npm run db:seed` chưa? Không seed thì không có user nào.
- Seed đọc `ADMIN_PASSWORD` **tại thời điểm chạy**. Sửa `.env` sau đó không đổi được mật khẩu đã hash. Đặt lại:
  ```bash
  npx prisma studio      # mở bảng users, xoá dòng admin
  npm run db:seed        # seed lại với mật khẩu mới
  ```

### `[auth][error] MissingSecret`

Thiếu `AUTH_SECRET`. Sinh: `openssl rand -base64 32`, dán vào `.env`, restart.

### Đăng nhập xong lại quay về trang login (vòng lặp)

- Production: `AUTH_URL` phải khớp chính xác domain thật, **có** `https://`, **không** có dấu `/` cuối.
- Đặt `AUTH_TRUST_HOST=true`.
- Dùng Cloudflare? SSL/TLS phải là `Full (strict)`, không phải `Flexible`.

### Bài hẹn giờ không tự đăng

1. Vercel → **Settings → Cron Jobs**: hai job có hiện không? Cron **không chạy** trên localhost.
2. `CRON_SECRET` đã đặt trên Vercel chưa? Thiếu là 401.
3. Thử tay:
   ```bash
   curl -H "Authorization: Bearer $CRON_SECRET" https://tên-miền/api/cron/publish
   ```
   Trả `{"published": 0}` là cron ổn — bài chưa tới giờ.
4. Cron chạy 5 phút/lần, nên trễ tối đa 5 phút là bình thường.

### Sửa bài xong nhưng trang public vẫn hiện nội dung cũ

Trang được cache bằng ISR. Đường ghi bình thường sẽ gọi `revalidateTag` tự động. Nếu vẫn cũ:
- Đợi 60 giây (trang chủ có `revalidate = 60`).
- Hard refresh: `Ctrl+Shift+R`.
- Vẫn cũ trên production → Vercel → Deployments → **Redeploy** và **bỏ tick** "Use existing Build Cache".

### Lượt xem không tăng

Đúng thiết kế: chỉ đếm sau khi người đọc ở lại **5 giây**, và **một lần mỗi phiên trình duyệt**. Muốn test lại, mở cửa sổ ẩn danh.

Con số trên trang là `viewCount`, do cron rollup cập nhật **mỗi giờ**. Bảng `article_views` mới là số thật, cập nhật tức thì.

### Giao diện nháy trắng rồi mới sang dark mode

Script `theme-init` chưa chạy. Kiểm tra `<Script id="theme-init" strategy="beforeInteractive">` còn trong `layout.tsx`, và `script-src` trong CSP có `'unsafe-inline'`.

### Vào `/` bị lỗi 404

Middleware phải chuyển hướng `/` → `/vi`. Kiểm tra `src/middleware.ts` tồn tại và `matcher` chưa bị sửa. Restart dev server sau khi đổi middleware — Next.js không hot-reload file này.

---

## Lúc build / deploy

### Build lỗi: `PrismaClientInitializationError` trong lúc build trên Vercel

Build script đã có `prisma generate`. Nếu vẫn lỗi, nghĩa là có trang chạy query DB lúc build mà `DATABASE_URL` chưa được đặt trên Vercel. Thêm biến vào **cả** Production, Preview và Development.

### Build lỗi: `Dynamic server usage: Page couldn't be rendered statically`

Một trang dùng `cookies()`, `headers()` hoặc `searchParams` nhưng đang cố render tĩnh. Thêm vào đầu file:
```ts
export const dynamic = "force-dynamic";
```

### `Error: Too many connections` trên production

`DATABASE_URL` đang trỏ cổng 5432 (direct). Trên serverless phải dùng pooler:
```
...pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
```

### CSS vỡ hết sau khi deploy

Dùng Cloudflare? Tắt **Auto Minify** trong mục Speed. Nó băm nát file CSS đã build.

### Lighthouse dưới 95

Chạy trên bản **production build**, không phải dev:
```bash
npm run build && npm start
```
Dev mode luôn cho điểm thấp — đó là chuyện bình thường.

Nếu bản production vẫn thấp, thủ phạm thường là:
- Bài viết có ảnh quá to → nén trước khi upload, hoặc để Cloudinary transform
- Bạn đã thêm Google Analytics hoặc font ngoài
- Ảnh bìa thiếu `priority` ở màn hình đầu

---

## Vẫn không sửa được?

Thu thập đúng ba thứ này trước khi đi hỏi:
1. Lệnh bạn đã chạy
2. **Toàn bộ** thông báo lỗi, không cắt xén
3. Kết quả của:
   ```bash
   node -v && npm -v && npx prisma -v
   ```

Log là ở đây:
- Local: terminal đang chạy `npm run dev`
- Production: Vercel → project → **Logs**
- Database: Supabase → **Logs → Postgres**
