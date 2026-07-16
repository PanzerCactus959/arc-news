# Đưa lên mạng

Thứ tự: Database → Vercel → Cloudinary → Domain → Cloudflare → Cron.

---

## 1. Đưa code lên GitHub

```bash
git init
git add .
git commit -m "khoi tao arc news"
git branch -M main
git remote add origin https://github.com/<tài-khoản>/arc-news.git
git push -u origin main
```

Kiểm tra `.env` **không** nằm trong repo:
```bash
git ls-files | grep "\.env$"      # phải không ra gì
```
Nếu lỡ commit `.env`, coi như mọi khoá đã lộ — đổi hết mật khẩu DB và `AUTH_SECRET`.

## 2. Supabase (production database)

Nếu ở bước cài đặt bạn đã dùng Supabase thì dùng luôn project đó, bỏ qua mục này.

1. Tạo project tại <https://supabase.com>, region `Southeast Asia (Singapore)`.
2. Lấy `DATABASE_URL` (pooler, cổng 6543) và `DIRECT_URL` (direct, cổng 5432).
3. Từ máy bạn, trỏ `.env` sang DB production rồi chạy:
   ```bash
   npx prisma db push
   npm run db:search
   npm run db:seed
   ```
4. Nhớ trỏ `.env` về DB local sau khi xong, nếu không bạn sẽ sửa dữ liệu thật khi dev.

**Free tier tự tạm dừng project sau 7 ngày không hoạt động.** Với site có traffic thì không sao. Nếu site vắng khách giai đoạn đầu, đặt một cron ping hàng ngày hoặc nâng lên gói Pro.

## 3. Vercel

1. <https://vercel.com> → **Add New → Project** → chọn repo.
2. Framework tự nhận là Next.js. Không sửa Build Command.
3. Mở **Environment Variables**, thêm cho cả ba môi trường (Production, Preview, Development):

   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | chuỗi pooler của Supabase |
   | `DIRECT_URL` | chuỗi direct của Supabase |
   | `AUTH_SECRET` | `openssl rand -base64 32` — **khác** với local |
   | `AUTH_URL` | `https://tên-miền-của-bạn` |
   | `AUTH_TRUST_HOST` | `true` |
   | `NEXT_PUBLIC_SITE_URL` | `https://tên-miền-của-bạn` |
   | `NEXT_PUBLIC_SITE_NAME` | `ARC News` |
   | `CLOUDINARY_CLOUD_NAME` | |
   | `CLOUDINARY_API_KEY` | |
   | `CLOUDINARY_API_SECRET` | |
   | `CRON_SECRET` | `openssl rand -base64 32` |

   `ADMIN_EMAIL` / `ADMIN_PASSWORD` chỉ cần khi chạy seed, **không** cần đưa lên Vercel.

4. **Deploy**. Lần đầu mất ~2 phút.
5. Mở URL `*.vercel.app`, kiểm tra trang chủ lên được.

## 4. Domain

1. Mua tên miền (Namecheap, Cloudflare Registrar, Porkbun…).
2. Vercel → project → **Settings → Domains** → **Add** → nhập tên miền.
3. Vercel hiện bản ghi DNS cần tạo:
   - gốc `@` → bản ghi `A` trỏ `76.76.21.21`
   - `www` → bản ghi `CNAME` trỏ `cname.vercel-dns.com`
4. Vào nhà cung cấp domain, tạo đúng hai bản ghi đó.
5. Đợi DNS lan truyền (5 phút đến 2 giờ).
6. **HTTPS tự động** — Vercel cấp chứng chỉ Let's Encrypt, không cần làm gì. Header HSTS đã bật sẵn trong `next.config.ts`.
7. Quay lại Vercel, sửa `AUTH_URL` và `NEXT_PUBLIC_SITE_URL` thành domain thật, rồi **Redeploy** (biến `NEXT_PUBLIC_*` được nhúng lúc build, không đổi được nếu không build lại).

## 5. Cloudflare (không bắt buộc)

Vercel đã có CDN sẵn. Chỉ thêm Cloudflare nếu bạn cần: chống DDoS mạnh hơn, WAF, hoặc analytics riêng.

1. Thêm domain vào Cloudflare, đổi nameserver tại nhà cung cấp domain.
2. Tạo bản ghi như mục 4, bật đám mây cam (proxy).
3. **SSL/TLS → bắt buộc chọn `Full (strict)`.** Chọn `Flexible` sẽ gây vòng lặp chuyển hướng vô tận với Vercel.
4. **Speed → tắt Auto Minify** (Next.js đã minify, Cloudflare minify lại sẽ hỏng hash).
5. **Caching → Configuration → Respect Existing Headers.** Đừng để Cloudflare tự quyết cache, nó sẽ đánh nhau với ISR.

## 6. Cron

`vercel.json` đã khai báo sẵn:

| Đường dẫn | Lịch | Việc |
|---|---|---|
| `/api/cron/publish` | mỗi 5 phút | đăng bài đã tới giờ hẹn |
| `/api/cron/rollup-views` | mỗi giờ | cộng dồn lượt xem vào `viewCount` |

Sau khi deploy, mở Vercel → **Settings → Cron Jobs**, xác nhận hai job hiện ra. Nếu chưa có, redeploy.

Cron gọi kèm header `Authorization: Bearer $CRON_SECRET`. Thiếu `CRON_SECRET` → cả hai job trả 401 và bài hẹn giờ sẽ không bao giờ lên.

Thử tay:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://tên-miền/api/cron/publish
```

## 7. Sau khi deploy

### Backup

Supabase Free giữ backup 7 ngày, Pro giữ 30 ngày. Đừng chỉ dựa vào đó — tự dump định kỳ:

```bash
pg_dump "$DIRECT_URL" -Fc -f "arcnews-$(date +%Y%m%d).dump"
```

Đặt lịch chạy hàng tuần trên máy bạn (cron / Task Scheduler), lưu vào ổ khác hoặc cloud storage.

### Restore

```bash
pg_restore --clean --if-exists -d "$DIRECT_URL" arcnews-20260715.dump
npm run db:search      # cột generated không nằm trong dump, phải tạo lại
```

**Diễn tập restore một lần vào một database rỗng trước khi bạn thật sự cần nó.** Backup chưa từng restore thử không phải là backup.

### Monitoring

- **Vercel → Analytics**: lượng truy cập, Core Web Vitals thật từ người dùng.
- **Vercel → Logs**: log runtime, giữ 1 giờ ở Free / 1 ngày ở Pro.
- **Supabase → Reports**: số connection, query chậm, dung lượng.
- Uptime: cắm domain vào <https://betteruptime.com> hoặc <https://uptimerobot.com> (đều có free tier), báo qua email khi site chết.

Ngưỡng cần để ý:
- Supabase Free giới hạn 500 MB dữ liệu và ~60 connection. Chuỗi pooler + `connection_limit=1` là thứ giữ bạn dưới ngưỡng đó.
- Vercel Free giới hạn 100 GB băng thông/tháng.

### Logs

```bash
npm i -g vercel
vercel login
vercel logs <tên-project> --follow
```

### Cập nhật code

```bash
git add .
git commit -m "mo ta thay doi"
git push
```
Vercel tự deploy. Mỗi pull request có URL preview riêng — dùng nó để xem trước, đừng đẩy thẳng lên main những thay đổi lớn.

Nếu bản mới hỏng: Vercel → **Deployments** → chọn bản cũ → **Promote to Production**. Rollback trong 10 giây.

### Đổi schema database

```bash
# sửa prisma/schema.prisma, rồi:
npx prisma migrate dev --name mo_ta_thay_doi     # trên máy
git push                                          # Vercel build lại
npx prisma migrate deploy                         # chạy migration lên production
```
**Đừng bao giờ `prisma db push` vào database production đang có dữ liệu** — nó có thể xoá cột không hỏi.

### Bảo mật

Việc cần làm ngay sau deploy:
- [ ] Đổi `ADMIN_PASSWORD` khỏi giá trị trong `.env.example`
- [ ] `AUTH_SECRET` trên production khác hoàn toàn với local
- [ ] Bật 2FA cho tài khoản GitHub, Vercel, Supabase
- [ ] Kiểm tra `/admin` trả về redirect khi chưa đăng nhập
- [ ] Kiểm tra header bảo mật: <https://securityheaders.com>

Đã có sẵn trong code: CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, cookie httpOnly + secure + sameSite, Zod validate mọi input, DOMPurify sanitize HTML ở server, Prisma tham số hoá truy vấn (chống SQL injection), rate limit trên endpoint đếm view.

Chưa có, tự thêm nếu cần: rate limit trên trang đăng nhập (thêm Upstash Redis), WAF (Cloudflare).
