/**
 * Định kỳ xóa user role GUEST đã hết hạn lưu trú:
 * - Có check_out: xóa sau 1 ngày kể từ ngày checkout (cho guest dùng hết ngày checkout)
 * - Không có check_out: xóa nếu tạo > GUEST_STALE_DAYS ngày (mặc định 90)
 *
 * Env:
 * - GUEST_EXPIRED_CLEANUP_ENABLED=false — tắt
 * - GUEST_EXPIRED_CLEANUP_INTERVAL_MS (mặc định 3600000 = 1 giờ, tối thiểu 60s)
 * - GUEST_STALE_DAYS (mặc định 90) — số ngày tối đa guest không có check_out được giữ lại
 */
import dotenv from 'dotenv';
import { userModel } from '../_models/userModel.js';
import logger from '../_utils/logger.js';

dotenv.config();

const ONE_HOUR_MS = 60 * 60 * 1000;
const MIN_INTERVAL_MS = 60 * 1000;
const DEFAULT_STALE_DAYS = 90;

export async function purgeExpiredGuestUsers(): Promise<number> {
  try {
    const raw = process.env.GUEST_STALE_DAYS;
    const staleDays = raw ? Math.max(1, parseInt(raw, 10) || DEFAULT_STALE_DAYS) : DEFAULT_STALE_DAYS;

    const deleted = await userModel.deleteExpiredGuests(staleDays);
    if (deleted > 0) {
      logger.info({ deleted, staleDays }, '[ExpiredGuestCleanup] Đã xóa guest hết hạn');
    } else {
      logger.debug('[ExpiredGuestCleanup] Không có guest hết hạn cần xóa');
    }
    return deleted;
  } catch (err) {
    logger.error({ err }, '[ExpiredGuestCleanup] Lỗi khi xóa guest hết hạn');
    return 0;
  }
}

let intervalId: ReturnType<typeof setInterval> | null = null;

export function startExpiredGuestCleanupScheduler(): void {
  if (process.env.GUEST_EXPIRED_CLEANUP_ENABLED === 'false') {
    logger.info('[ExpiredGuestCleanup] Tắt (GUEST_EXPIRED_CLEANUP_ENABLED=false)');
    return;
  }
  if (intervalId) return;

  const raw = process.env.GUEST_EXPIRED_CLEANUP_INTERVAL_MS;
  const parsed = raw !== undefined && raw !== '' ? parseInt(raw, 10) : NaN;
  const ms = Math.max(
    MIN_INTERVAL_MS,
    Number.isFinite(parsed) && parsed > 0 ? parsed : ONE_HOUR_MS,
  );

  logger.info({ intervalMs: ms }, '[ExpiredGuestCleanup] Scheduler started');
  void purgeExpiredGuestUsers();
  intervalId = setInterval(() => {
    void purgeExpiredGuestUsers();
  }, ms);
}
