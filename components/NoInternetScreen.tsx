import React, { useState } from 'react';
import { WifiOff, Wifi, RefreshCw, Phone } from 'lucide-react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useTranslation } from '../contexts/LanguageContext';

const NoInternetScreen: React.FC = () => {
  const { isOnline, wasOffline } = useNetworkStatus(false); // NetworkStatusBanner handles auto-reload
  const { t } = useTranslation();
  const [checking, setChecking] = useState(false);

  // Never been offline this session → nothing to show
  if (isOnline && !wasOffline) return null;

  const handleRetry = () => {
    setChecking(true);
    setTimeout(() => setChecking(false), 3000);
  };

  // Was offline and connection just restored → brief success screen before auto-reload
  if (isOnline && wasOffline) {
    return (
      <div
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-slate-900 via-slate-800 to-slate-700"
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mb-6">
          <div className="w-24 h-24 rounded-3xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
            <Wifi size={44} className="text-emerald-400" strokeWidth={1.5} />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">
          {t('no_internet_restored_title') || 'Connection Restored'}
        </h1>
        <p className="text-sm text-white/60 font-medium flex items-center gap-2">
          <RefreshCw size={14} className="animate-spin flex-shrink-0" />
          {t('no_internet_reloading') || 'Reloading app...'}
        </p>
      </div>
    );
  }

  // Offline
  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-slate-900 via-slate-800 to-slate-700"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* Icon */}
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center">
          <WifiOff size={44} className="text-amber-400" strokeWidth={1.5} />
        </div>
        <div className="absolute inset-0 rounded-3xl border-2 border-amber-400/30 animate-ping" />
      </div>

      {/* Title */}
      <h1 className="text-2xl font-bold text-white mb-2 leading-tight">
        {t('no_internet_title') || 'No Internet Connection'}
      </h1>
      <p className="text-sm text-white/60 mb-1 font-medium">
        {t('no_internet_subtitle') || 'App features are currently unavailable'}
      </p>

      {/* Description card */}
      <div className="max-w-xs mt-4 mb-8 bg-white/8 border border-white/15 rounded-2xl p-4 text-left space-y-3">
        <p className="text-sm text-white/80 leading-relaxed">
          {t('no_internet_desc') || 'Please connect to the resort WiFi or enable your mobile data to continue using the app.'}
        </p>
        <div className="flex items-start gap-2 pt-2 border-t border-white/10">
          <Phone size={14} className="text-white/40 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-white/50 leading-relaxed">
            {t('no_internet_contact_hint') || 'For urgent assistance, dial extension'}{' '}
            <span className="text-white/70 font-semibold">0</span>{' '}
            {t('no_internet_from_room') || 'from your in-room phone.'}
          </p>
        </div>
      </div>

      {/* Retry button */}
      <div className="w-full max-w-xs">
        <button
          type="button"
          onClick={handleRetry}
          disabled={checking}
          className="w-full flex items-center justify-center gap-2.5 px-6 py-4 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base rounded-xl min-h-[52px] transition-colors touch-manipulation"
        >
          <RefreshCw size={18} className={checking ? 'animate-spin' : ''} strokeWidth={2} />
          {checking
            ? (t('no_internet_checking') || 'Checking connection...')
            : (t('no_internet_retry') || 'Check Connection')}
        </button>
      </div>
    </div>
  );
};

export default NoInternetScreen;
