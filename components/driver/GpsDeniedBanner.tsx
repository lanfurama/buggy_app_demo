import React from 'react';
import { MapPinOff, RefreshCw, ArrowUpRight } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

interface GpsDeniedBannerProps {
  onRetry: () => void;
}

export const GpsDeniedBanner: React.FC<GpsDeniedBannerProps> = React.memo(({ onRetry }) => {
  const { t } = useTranslation();

  return (
    <div className="mx-3 mt-3 rounded-[16px] bg-red-50 border border-red-200 shadow-[0_4px_16px_rgba(239,68,68,0.12)] p-3.5">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
          <MapPinOff size={18} className="text-white" strokeWidth={2.25} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-barlow text-[14px] font-semibold text-red-900 tracking-tight">{t('gps_denied_title')}</h4>
          <p className="font-barlow text-[12px] text-red-700 mt-1 leading-relaxed tracking-tight">{t('gps_denied_driver_desc')}</p>
          <p className="font-barlow text-[10px] text-red-500 mt-1.5 uppercase tracking-[0.15em] font-semibold">{t('gps_open_settings')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 w-full flex items-center justify-between gap-2 rounded-full bg-[#0a0a0a] hover:bg-gray-900 pl-5 pr-1.5 py-1.5 font-barlow text-[14px] font-semibold text-white touch-manipulation transition-all min-h-[52px] active:scale-[0.98] tracking-tight"
      >
        <span className="flex items-center gap-2">
          <RefreshCw size={14} strokeWidth={2.25} />
          {t('gps_retry')}
        </span>
        <span className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0">
          <ArrowUpRight size={14} className="text-white" strokeWidth={2.5} />
        </span>
      </button>
    </div>
  );
});
