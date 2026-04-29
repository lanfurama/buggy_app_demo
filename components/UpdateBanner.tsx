import React, { memo } from 'react';
import { RefreshCw, Download } from 'lucide-react';
import { useVersionCheck } from '../hooks/useVersionCheck';

/**
 * Hiện banner khi phát hiện bản cập nhật mới.
 * Đếm ngược 3, 2, 1 rồi auto refresh.
 */
export const UpdateBanner: React.FC = memo(() => {
  const { updateAvailable, countdown } = useVersionCheck();

  if (!updateAvailable) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[10000] bg-blue-600 text-white px-4 py-3.5 shadow-2xl animate-slide-down"
      style={{
        transform: 'translateZ(0)',
        willChange: 'transform',
      }}
    >
      <div className="flex items-center justify-center gap-2 text-sm font-bold">
        <Download className="w-5 h-5 flex-shrink-0" />
        <span>Có bản cập nhật mới!</span>
        <RefreshCw className="w-4 h-4 animate-spin flex-shrink-0" />
      </div>
      <div className="text-xs font-medium opacity-90 text-center mt-1">
        Trang sẽ tự động tải lại sau{countdown !== null ? ` ${countdown}` : ''} giây...
      </div>
    </div>
  );
});

UpdateBanner.displayName = 'UpdateBanner';
