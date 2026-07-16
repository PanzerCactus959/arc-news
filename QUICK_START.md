# Quick Start

Dành cho người đã có Node 20+ và một database PostgreSQL. Nếu chưa có gì, đọc [INSTALL.md](./INSTALL.md).

```bash
# 1. Cài dependency
npm install

# 2. Tạo file môi trường
cp .env.example .env

# 3. Sinh AUTH_SECRET và dán vào .env
openssl rand -base64 32
```

Mở `.env`, điền tối thiểu 4 dòng:

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."     # giống DATABASE_URL nếu chạy Postgres local
AUTH_SECRET="chuỗi vừa sinh"
ADMIN_PASSWORD="mật khẩu ít nhất 8 ký tự"
```

```bash
# 4. Tạo bảng + full-text search + dữ liệu mẫu (một lệnh)
npm run setup

# 5. Chạy
npm run dev
```

| Địa chỉ | Là gì |
|---|---|
| http://localhost:3000 | trang chủ (tự chuyển sang /vi hoặc /en) |
| http://localhost:3000/admin | quản trị |

Đăng nhập bằng `ADMIN_EMAIL` + `ADMIN_PASSWORD` trong `.env`.

Cloudinary chưa cấu hình cũng không sao — mọi thứ chạy, chỉ upload ảnh là lỗi. Xem [INSTALL.md](./INSTALL.md#cloudinary) khi cần.
