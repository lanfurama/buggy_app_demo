import React from 'react';
import { X, Trash2, Sparkles } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';
import type { AiStatusConfig } from '../types';
import { CATEGORIES } from '../constants';

interface Props {
  title: string;
  useTitleKey: boolean;
  isGuest: boolean;
  aiStatusConfig: AiStatusConfig;
  messagesCount: number;
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  onClearChat: () => void;
  onClose: () => void;
}

export const ConciergeChatHeader: React.FC<Props> = ({
  title, useTitleKey, isGuest, aiStatusConfig, messagesCount,
  activeCategory, onCategoryChange, onClearChat, onClose,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex-shrink-0 bg-white border-b border-gray-200 z-10">
      <div
        className="flex items-center gap-2.5 px-3 py-2"
        style={isGuest ? { paddingTop: 'max(0.5rem, env(safe-area-inset-top))' } : undefined}
      >
        {/* Avatar */}
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center flex-shrink-0 relative">
          <Sparkles size={17} className="text-white" />
          <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${aiStatusConfig.dotClass}`} />
        </div>

        {/* Title + status */}
        <div className="flex-1 min-w-0">
          <h2 className="text-[14px] font-bold text-gray-900 leading-tight truncate">
            {useTitleKey ? (t(title) || title) : title}
          </h2>
          <div className="flex items-center gap-1 mt-0.5">
            <span className={`text-[10px] font-medium tracking-wide ${aiStatusConfig.textClass}`}>
              {aiStatusConfig.label}
            </span>
          </div>
        </div>

        {/* Actions */}
        {messagesCount > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 active:scale-90 transition-all shrink-0 touch-manipulation"
            aria-label={t('clear_chat') || 'Clear chat'}
          >
            <Trash2 size={15} strokeWidth={2} />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 active:scale-90 transition-all shrink-0 touch-manipulation"
          aria-label={t('close_button')}
        >
          <X size={17} strokeWidth={2} />
        </button>
      </div>

      {/* Category filter */}
      {isGuest && (
        <div className="flex gap-1.5 px-3 pb-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map(cat => {
            const CatIcon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onCategoryChange(cat.id)}
                className={`flex-shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                <CatIcon size={11} strokeWidth={2} />
                {t(cat.labelKey)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
