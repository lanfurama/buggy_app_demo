import React from 'react';
import { Sparkles, CheckCheck } from 'lucide-react';
import { useTranslation } from '../../../contexts/LanguageContext';
import { RichBlockRenderer } from '../RichBlockRenderer';
import type { ChatMode } from '../types';

interface Props {
  item: any;
  isGuest: boolean;
  mode: ChatMode;
  onAction?: (action: string) => void;
}

export const MessageBubble: React.FC<Props> = ({ item, isGuest, mode, onAction }) => {
  const { t } = useTranslation();
  const isUser = item.role === 'user';
  const hasRichBlocks = !isUser && item.responseBlocks?.length > 0;

  const senderLabel = isUser
    ? (isGuest ? (t('you') || 'Guest') : 'You')
    : (item.role === 'model'
        ? (isGuest ? (t('concierge_ai') || 'AI Concierge') : 'AI')
        : (t('staff_response') || 'Concierge Staff'));

  const timestamp = item.timestamp
    ? new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  // User message — compact bubble, right-aligned
  if (isUser) {
    return (
      <div className="flex flex-col items-end animate-in fade-in slide-in-from-bottom-2 duration-300">
        <span className="text-[10px] font-black uppercase tracking-widest mb-1 px-1 text-emerald-700">
          {senderLabel}
        </span>
        <div className="flex justify-end pl-12">
          <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm bg-emerald-700 text-white border border-emerald-800 shadow-sm">
            <p className="whitespace-pre-wrap text-[14px] font-semibold leading-relaxed">{item.text}</p>
            <div className="flex items-center gap-1.5 mt-1.5 justify-end">
              <span className="text-[9px] font-bold text-emerald-200">{timestamp}</span>
              <CheckCheck size={11} className="text-emerald-300" strokeWidth={2.5} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // AI message with rich blocks — wide card layout, no excessive rounding
  if (hasRichBlocks) {
    return (
      <div className="flex flex-col items-start animate-in fade-in slide-in-from-bottom-2 duration-300">
        <span className="text-[10px] font-black uppercase tracking-widest mb-1 px-1 text-gray-400">
          {senderLabel}
        </span>
        <div className="flex justify-start pr-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5 shadow-sm">
            <Sparkles size={14} className="text-white" />
          </div>
          <div className="flex-1 min-w-0 max-w-[calc(100%-2.5rem)] bg-white rounded-2xl rounded-tl-sm border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-3.5 py-3">
              <RichBlockRenderer blocks={item.responseBlocks} onAction={onAction} />
            </div>
            <div className="px-3.5 pb-2">
              <span className="text-[9px] font-bold text-gray-400">{timestamp}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // AI plain text message — standard bubble
  return (
    <div className="flex flex-col items-start animate-in fade-in slide-in-from-bottom-2 duration-300">
      <span className="text-[10px] font-black uppercase tracking-widest mb-1 px-1 text-gray-400">
        {senderLabel}
      </span>
      <div className="flex justify-start pr-10">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5 shadow-sm">
          <Sparkles size={14} className="text-white" />
        </div>
        <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm bg-white text-gray-900 border border-gray-200 shadow-sm">
          <p className="whitespace-pre-wrap text-[14px] font-medium leading-relaxed">{item.text}</p>
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="text-[9px] font-bold text-gray-400">{timestamp}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
