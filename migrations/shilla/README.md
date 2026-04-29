# Shilla Resort – Database Setup

Bộ migration này tạo database riêng cho demo resort Shilla, **không đụng** vào DB Furama hiện tại.

## Tiền đề
- Repo không có file schema master (CLAUDE.md đề cập `buggy_app_intercontinental.sql` nhưng file đó không tồn tại).
- Schema "nguồn sự thật" đang nằm trong DB Furama đang chạy (`furama_resort_digital_concierge`).
- → Cách an toàn: dump schema từ Furama → apply cho Shilla.

## Thứ tự chạy

```bash
# 1. Bootstrap: tạo DB + clone schema từ Furama
bash migrations/shilla/setup_shilla_db.sh

# 2. Seed toàn bộ data demo (UI config, staff, locations, menu, guests)
psql -h 27.71.229.4 -p 6243 -U postgres -d furama_resort_digital_concierge_shilla \
  -f migrations/shilla/seed_shilla_all.sql

# 3. (Tuỳ chọn) Seed buggy inventory từ intercon
psql -h 27.71.229.4 -p 6243 -U postgres -d furama_resort_digital_concierge_shilla \
  -f migrations/intercon/insert_buggy_inventory.sql
```

## Login codes cho demo

| Role       | Username  | Password |
| ---------- | --------- | -------- |
| Admin      | `admin01` | `123`    |
| Driver     | `driver01`| `123`    |
| Staff      | `staff01` | `123`    |
| Reception  | `rec01`   | `123`    |
| Supervisor | `sup01`   | `123`    |

**Guest check-in codes:** `KOR1501`, `JPN1502`, `USA2001`, `VNM2002`

## Chạy dev server cho Shilla

Thêm vào `package.json`:
```json
"dev:shilla": "cross-env NODE_ENV=development DB_NAME=furama_resort_digital_concierge_shilla tsx server.js"
```

Sau đó: `npm run dev:shilla`

## Rollback (nếu demo xong muốn xoá)

```bash
dropdb -h 27.71.229.4 -p 6243 -U postgres furama_resort_digital_concierge_shilla
```
