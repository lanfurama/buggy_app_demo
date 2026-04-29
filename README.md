# InterContinental Danang — Digital Concierge

## Chạy nhanh

```bash
npm install
npm run dev
```

Truy cập: **http://localhost:8007**

---

## Cấu hình `.env`

Sao chép từ file mẫu:

```bash
cp env-template.txt .env
```

Các giá trị cần điền:

| Biến | Mô tả |
|------|-------|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Thông tin kết nối PostgreSQL |
| `VITE_GEMINI_API_KEY` | API key Gemini AI (lấy tại [aistudio.google.com](https://aistudio.google.com/app/apikey)) |
| `PORT` | Port server (mặc định `8007`) |

---

## Seed Database (lần đầu)

Nếu cần khởi tạo data mẫu vào database trắng:

```bash
psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f migrations/buggy_app_intercontinental.sql
```

> **Lưu ý:** File này chỉ insert data, **không tạo bảng**. Database phải đã có schema sẵn.  
> Nếu database đã có data thì **không cần chạy** (sẽ lỗi duplicate key).

---

## Lệnh khác

| Lệnh | Mô tả |
|------|-------|
| `npm run build` | Build frontend production |
| `npm run generate-ssl` | Tạo SSL certificate tự ký |
| `npm run dev:https` | Chạy với HTTPS |
| `npm run export-accounts` | Xuất danh sách tài khoản ra Excel |
| `npm run test` | Chạy unit tests |

---

## Đường dẫn đăng nhập

| Vai trò | Đường dẫn |
|---------|-----------|
| Khách | `/login` |
| Staff | `/staff/login` |
| Driver | `/driver/login` |
| Reception | `/reception/login` |
| Supervisor | `/supervisor/login` |
| Admin | `/admin/login` |

---

Xem hướng dẫn sử dụng đầy đủ: [`INTERCONTINENTAL_DIGITAL_CONCIERGE_DOCUMENT.md`](./INTERCONTINENTAL_DIGITAL_CONCIERGE_DOCUMENT.md)
