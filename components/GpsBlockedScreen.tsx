import React, { useState } from 'react';
import { MapPinOff, RefreshCw, LogOut, ArrowLeft, Settings } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';

interface GpsBlockedScreenProps {
  /** Called when user taps the "Retry GPS" button */
  onRetry?: () => void;
  /** Called when user taps the exit / logout / back button */
  onExit: () => void;
  /** Label for the exit button */
  exitLabel?: string;
  /** Icon to use for the exit button */
  exitIcon?: 'logout' | 'back';
  /** Visual theme */
  theme?: 'driver' | 'guest';
}

const GpsBlockedScreen: React.FC<GpsBlockedScreenProps> = ({
  onRetry,
  onExit,
  exitLabel,
  exitIcon = 'logout',
  theme = 'driver',
}) => {
  const { t } = useTranslation();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    onRetry();
    // Give GPS a few seconds to respond before re-enabling the button
    setTimeout(() => setRetrying(false), 5000);
  };

  const isDriver = theme === 'driver';
  const bg = isDriver
    ? 'bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-800'
    : 'bg-gradient-to-b from-slate-900 via-slate-800 to-slate-700';

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 text-center ${bg}`}
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* Icon */}
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center">
          <MapPinOff size={44} className="text-red-400" strokeWidth={1.5} />
        </div>
        {/* Pulse ring */}
        <div className="absolute inset-0 rounded-3xl border-2 border-red-400/30 animate-ping" />
      </div>

      {/* Title */}
      <h1 className="text-2xl font-bold text-white mb-2 leading-tight">
        {t('gps_blocked_title')}
      </h1>
      <p className="text-sm text-white/60 mb-1 font-medium">
        {t('gps_blocked_subtitle')}
      </p>

      {/* Description */}
      <div className="max-w-xs mt-4 mb-8 bg-white/8 border border-white/15 rounded-2xl p-4 text-left space-y-3">
        <p className="text-sm text-white/80 leading-relaxed">
          {isDriver
            ? t('gps_blocked_driver_desc')
            : t('gps_blocked_guest_desc')}
        </p>
        <div className="flex items-start gap-2 pt-1 border-t border-white/10">
          <Settings size={14} className="text-white/40 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-white/50 leading-relaxed">
            {t('gps_blocked_settings_hint')}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="w-full max-w-xs flex flex-col gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="w-full flex items-center justify-center gap-2.5 px-6 py-4 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base rounded-xl min-h-[52px] transition-colors"
          >
            <RefreshCw size={18} className={retrying ? 'animate-spin' : ''} />
            {retrying ? t('gps_blocked_checking') : t('gps_blocked_retry')}
          </button>
        )}
        <button
          type="button"
          onClick={onExit}
          className="w-full flex items-center justify-center gap-2.5 px-6 py-4 bg-white/10 hover:bg-white/15 active:bg-white/20 border border-white/20 text-white font-semibold text-base rounded-xl min-h-[52px] transition-colors"
        >
          {exitIcon === 'logout' ? <LogOut size={18} /> : <ArrowLeft size={18} />}
          {exitLabel || t('gps_blocked_exit')}
        </button>
      </div>
    </div>
  );
};

export default GpsBlockedScreen;
