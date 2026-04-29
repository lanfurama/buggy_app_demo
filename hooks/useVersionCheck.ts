import { useState, useEffect, useRef, useCallback } from 'react';

const POLL_INTERVAL = 30_000; // 30 giây
const COUNTDOWN_SECONDS = 3; // Đếm ngược 3 giây

interface VersionInfo {
  buildTime: number;
  hash: string;
}

export function useVersionCheck() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const initialVersion = useRef<VersionInfo | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Xóa hết Service Worker cache + unregister rồi reload
  // Cần thiết vì sw.js đang cacheFirst cho JS/CSS → reload vẫn chạy bundle cũ
  const hardReload = useCallback(async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Bỏ qua lỗi — vẫn reload
    }
    window.location.reload();
  }, []);

  // Bắt đầu đếm ngược rồi reload
  const startCountdown = useCallback(() => {
    setUpdateAvailable(true);
    setCountdown(COUNTDOWN_SECONDS);

    let remaining = COUNTDOWN_SECONDS;
    countdownRef.current = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        hardReload();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  }, [hardReload]);

  // Dev mode: bắt sự kiện Vite HMR beforeFullReload
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (!import.meta.hot) return;

    // Khi Vite detect file thay đổi cần full reload (ví dụ sau git pull)
    // Trả về Promise không bao giờ resolve → block Vite's reload
    // Sau countdown xong, ta tự gọi location.reload()
    import.meta.hot.on('vite:beforeFullReload', () => {
      startCountdown();
      // Block Vite's auto reload bằng cách trả về promise không resolve
      return new Promise<void>(() => {});
    });

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [startCountdown]);

  // Production: poll version.json
  useEffect(() => {
    if (import.meta.env.DEV) return;

    async function checkVersion() {
      try {
        const res = await fetch('/version.json?t=' + Date.now(), {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data: VersionInfo = await res.json();

        if (!initialVersion.current) {
          initialVersion.current = data;
        } else if (data.hash !== initialVersion.current.hash) {
          if (timerRef.current) clearInterval(timerRef.current);
          startCountdown();
        }
      } catch {
        // Lỗi mạng → bỏ qua
      }
    }

    checkVersion();
    timerRef.current = setInterval(checkVersion, POLL_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [startCountdown]);

  return { updateAvailable, countdown };
}
