import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';
import type { AiStatus, AiStatusConfig } from '../types';

interface Props {
  aiStatus: AiStatus;
  aiStatusConfig: AiStatusConfig;
  onRetry: () => void;
}

export const AiStatusBanner: React.FC<Props> = ({ aiStatus, aiStatusConfig, onRetry }) => {
  const { t } = useTranslation();
  const isUnavailable = aiStatus === 'limited' || aiStatus === 'config_error' || aiStatus === 'error';

  if (!isUnavailable || aiStatus === 'initializing') return null;

  const isLimited = aiStatus === 'limited';

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-medium ${
      isLimited ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'
    }`}>
      <AlertTriangle size={14} className="flex-shrink-0" />
      <span className="flex-1 min-w-0 truncate">{aiStatusConfig.label}</span>
      <button
        onClick={onRetry}
        className={`shrink-0 p-1.5 rounded-lg transition-all active:scale-90 touch-manipulation ${
          isLimited ? 'hover:bg-amber-100' : 'hover:bg-red-100'
        }`}
        aria-label={t('retry') || 'Retry'}
      >
        <RefreshCw size={14} />
      </button>
    </div>
  );
};
