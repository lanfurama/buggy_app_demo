// Migrated from components/BuggyCancelDialog.tsx — re-homed inside BuggyRequest module.
// Replaces window.confirm (broken in Capacitor/WebView).
import React from 'react';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface RideCancelDialogProps {
  message: string;
  onConfirm: () => void;
  onDismiss: () => void;
}

export const RideCancelDialog: React.FC<RideCancelDialogProps> = ({ message, onConfirm, onDismiss }) => {
  const { t } = useTranslation();
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center px-4"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        background: 'rgba(9,23,40,0.5)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div className="absolute inset-0" onClick={onDismiss} />
      <div
        className="relative shadow-2xl p-5 w-full max-w-sm"
        style={{
          background: '#fffcf5',
          borderRadius: '20px',
          border: '1px solid rgba(196,138,58,0.2)',
          boxShadow: '0 8px 40px rgba(9,23,40,0.25)',
        }}
      >
        {/* Icon */}
        <div className="flex justify-center mb-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(193,57,43,0.08)', border: '1px solid rgba(193,57,43,0.2)' }}
          >
            <span className="text-xl">⚠️</span>
          </div>
        </div>
        <p className="text-sm text-center mb-4 leading-relaxed" style={{ color: '#4a3f30' }}>{message}</p>
        <div className="flex gap-2.5">
          <button
            onClick={onDismiss}
            className="flex-1 py-3 rounded-2xl font-semibold text-sm touch-manipulation transition-all"
            style={{ border: '1.5px solid rgba(196,138,58,0.3)', color: '#7a6a54', background: 'transparent' }}
          >
            {t('keep_ride')}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-2xl font-bold text-sm text-white touch-manipulation transition-all active:scale-[0.97]"
            style={{ background: 'linear-gradient(135deg, #c1392b, #a02e22)', boxShadow: '0 3px 12px rgba(193,57,43,0.35)' }}
          >
            {t('cancel_request')}
          </button>
        </div>
      </div>
    </div>
  );
};
