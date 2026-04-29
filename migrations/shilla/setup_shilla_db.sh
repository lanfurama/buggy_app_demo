#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Bootstrap DB cho resort demo Shilla.
# - Tạo database mới
# - Clone schema (CHỈ schema, KHÔNG data) từ DB Furama đang chạy
# - Không đụng data Furama hiện có
# -----------------------------------------------------------------------------
set -euo pipefail

# ─── Config (đọc từ .env nếu có, hoặc dùng default) ────────────────────────────
DB_HOST="${DB_HOST:-27.71.229.4}"
DB_PORT="${DB_PORT:-6243}"
DB_USER="${DB_USER:-postgres}"
SRC_DB="${SRC_DB:-furama_resort_digital_concierge}"
NEW_DB="${NEW_DB:-furama_resort_digital_concierge_shilla}"

export PGPASSWORD="${DB_PASSWORD:-Satthuskt321@}"

echo "==> Source DB : $SRC_DB @ $DB_HOST:$DB_PORT"
echo "==> Target DB : $NEW_DB"
echo ""

# ─── 0. Safety guards — chống huỷ nhầm DB production Furama ───────────────────
if [[ "$NEW_DB" == "$SRC_DB" ]]; then
  echo "REFUSE: target DB trùng source DB. Đổi NEW_DB env var."
  exit 1
fi
# Hardcode chặn: tên target KHÔNG được là các DB production biết trước
for FORBIDDEN in "furama_resort_digital_concierge" "furama_resort_digital_concierge_intercontinental"; do
  if [[ "$NEW_DB" == "$FORBIDDEN" ]]; then
    echo "REFUSE: target '$NEW_DB' là DB production. Script này chỉ tạo DB demo."
    exit 1
  fi
done

# ─── 1. Check source DB tồn tại (chỉ READ — không ghi gì lên source) ──────────
if ! psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -lqt | cut -d \| -f 1 | grep -qw "$SRC_DB"; then
  echo "ERROR: Source DB '$SRC_DB' không tồn tại."
  exit 1
fi

# ─── 2. Check target DB — drop nếu đã có (có FORCE_DROP=1 thì skip prompt) ────
if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -lqt | cut -d \| -f 1 | grep -qw "$NEW_DB"; then
  echo "WARNING: DB '$NEW_DB' đã tồn tại."
  if [[ "${FORCE_DROP:-0}" == "1" ]]; then
    echo "==> FORCE_DROP=1, dropping..."
    dropdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$NEW_DB"
  else
    read -p "Drop và tạo lại? (y/N) " -n 1 -r; echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
      dropdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$NEW_DB"
    else
      echo "Abort."
      exit 1
    fi
  fi
fi

# ─── 3. Tạo DB mới ─────────────────────────────────────────────────────────────
echo "==> Creating database..."
createdb -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$NEW_DB"

# ─── 4. Dump schema (KHÔNG data) từ Furama → apply vào Shilla ─────────────────
echo "==> Cloning schema from $SRC_DB..."
pg_dump \
  -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" \
  --schema-only \
  --no-owner \
  --no-privileges \
  "$SRC_DB" \
| psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$NEW_DB" -q

# ─── 5. Verify ─────────────────────────────────────────────────────────────────
TABLE_COUNT=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$NEW_DB" \
  -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'")

echo ""
echo "==> Done. DB '$NEW_DB' có $TABLE_COUNT bảng."
echo "==> Next step: chạy các file seed (xem migrations/shilla/README.md)"
