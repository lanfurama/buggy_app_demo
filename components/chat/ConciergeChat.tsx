import React, { useState, useRef, useMemo, useCallback } from 'react';
import { Coffee, Car, Sparkles } from 'lucide-react';
import { cancelRide, cancelServiceRequest, rateServiceRequest } from '../../services/dataService';
import { useTranslation } from '../../contexts/LanguageContext';
import { useToast } from '../../hooks/useToast';

import type { ConciergeChatProps, Suggestion } from './types';
import { SUGGESTIONS_MAP, MODE_CONFIG } from './constants';
import { useAiStatus } from './hooks/useAiStatus';
import { useGuestData } from './hooks/useGuestData';
import { useChatScroll } from './hooks/useChatScroll';
import { useChatSend } from './hooks/useChatSend';
import { ConciergeChatHeader } from './components/ConciergeChatHeader';
import { MessageBubble } from './components/MessageBubble';
import { RequestCard } from './components/RequestCard';
import { TypingIndicator } from './components/TypingIndicator';
import { AiStatusBanner } from './components/AiStatusBanner';
import { ChatInputBar } from './components/ChatInputBar';

const ConciergeChat: React.FC<ConciergeChatProps> = ({ onClose, mode = 'guest' }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const isGuest = mode === 'guest';
  const modeConfig = MODE_CONFIG[mode];
  const suggestions = SUGGESTIONS_MAP[mode];
  const scrollRef = useRef<HTMLDivElement>(null);

  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [activeRatingId, setActiveRatingId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  const { aiStatus, setAiStatus, aiStatusConfig, retryHealthCheck } = useAiStatus();
  const { messages, setMessages, requests, getRoomNumber, loadData, clearMessages } = useGuestData(isGuest);
  useChatScroll(scrollRef, [messages, isLoading]);
  const { handleSend } = useChatSend({ isGuest, input, setInput, isLoading, setIsLoading, setMessages, setAiStatus, getRoomNumber, loadData, scrollRef });

  const getSuggestionLabel = (s: Suggestion) => s.label || t(s.labelKey || '') || s.id;
  const getSuggestionText = (s: Suggestion) => s.text || t(s.textKey || '') || '';

  const combinedTimeline = useMemo(() => {
    if (!isGuest) return messages.map(m => ({ ...m, timelineType: 'MESSAGE' as const }));
    const timeline: any[] = [
      ...messages.map(m => ({ ...m, timelineType: 'MESSAGE' as const })),
      ...requests.map(r => ({ ...r, timelineType: 'REQUEST' as const })),
    ];
    return timeline
      .filter(item => {
        if (activeCategory === 'ALL') return true;
        const cat = item.timelineType === 'MESSAGE' ? (item.serviceType || 'GENERAL') : (item.type === 'FOOD_SERVICE' ? 'DINING' : item.type);
        return cat === activeCategory;
      })
      .sort((a, b) => {
        const diff = (a.timestamp || 0) - (b.timestamp || 0);
        if (diff !== 0) return diff;
        if (a.role === 'user' && b.role !== 'user') return -1;
        if (a.role !== 'user' && b.role === 'user') return 1;
        return 0;
      });
  }, [messages, requests, activeCategory, isGuest]);

  const handleClearChat = useCallback(() => {
    if (isGuest) clearMessages();
    else setMessages([]);
  }, [isGuest, clearMessages, setMessages]);

  const handleCancel = async (id: string, type: string) => {
    try {
      if (type === 'BUGGY') await cancelRide(id); else await cancelServiceRequest(id);
      toast.success(t('request_cancelled_success') || 'Cancelled');
      loadData();
    } catch { toast.error(t('cancel_failed') || 'Failed'); }
  };

  const handleRate = async (id: string, type: string) => {
    try {
      await rateServiceRequest(id, ratingValue, ratingComment, type);
      setActiveRatingId(null);
      setRatingComment('');
      toast.success(t('rating_submitted') || 'Thank you!');
      loadData();
    } catch { toast.error(t('rating_failed')); }
  };

  const handleBlockAction = (action: string) => {
    if (['book_buggy', 'order_food', 'book_spa'].includes(action)) onClose();
  };

  const placeholder = modeConfig.useTitleKey ? (t(modeConfig.placeholder) || modeConfig.placeholder) : modeConfig.placeholder;
  const lastIsModel = combinedTimeline.length > 0 && combinedTimeline[combinedTimeline.length - 1].role === 'model';

  return (
    <div className="flex flex-col h-full w-full bg-gray-50 overflow-hidden">
      <ConciergeChatHeader title={modeConfig.title} useTitleKey={modeConfig.useTitleKey} isGuest={isGuest} aiStatusConfig={aiStatusConfig} messagesCount={messages.length} activeCategory={activeCategory} onCategoryChange={setActiveCategory} onClearChat={handleClearChat} onClose={onClose} />

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {combinedTimeline.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-5 pb-8">
            <div className="w-20 h-20 rounded-2xl bg-white flex items-center justify-center shadow-lg relative border border-emerald-100">
              <Sparkles size={40} className="text-emerald-600" />
              {isGuest && (
                <>
                  <div className="absolute -top-2 -right-2 bg-emerald-600 p-1.5 rounded-xl shadow-md border-2 border-white">
                    <Coffee size={14} className="text-white" />
                  </div>
                  <div className="absolute -bottom-2 -left-2 bg-emerald-600 p-1.5 rounded-xl shadow-md border-2 border-white">
                    <Car size={14} className="text-white" />
                  </div>
                </>
              )}
            </div>
            <div className="text-center space-y-1.5 px-6">
              <h3 className="text-xl font-bold text-gray-900">
                {modeConfig.useTitleKey ? (t(modeConfig.welcomeTitle) || modeConfig.welcomeTitle) : modeConfig.welcomeTitle}
              </h3>
              <p className="text-sm text-gray-500 font-medium leading-relaxed">
                {modeConfig.useTitleKey ? (t(modeConfig.welcomeDesc) || modeConfig.welcomeDesc) : modeConfig.welcomeDesc}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 w-full max-w-sm mt-2 mx-auto">
              {suggestions.slice(0, 6).map(s => {
                const I = s.icon;
                return (
                  <button
                    key={s.id}
                    onClick={() => handleSend(getSuggestionText(s))}
                    disabled={isLoading}
                    className="flex items-center gap-2.5 p-3 bg-white rounded-xl border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all text-left active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none touch-manipulation"
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                      <I size={16} className="text-emerald-600" strokeWidth={2} />
                    </div>
                    <span className="text-[12px] font-semibold text-gray-700 leading-tight">{getSuggestionLabel(s)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {combinedTimeline.map(item => {
              if (item.timelineType === 'REQUEST' && isGuest) return (
                <div key={`req-${item.id}`} className="animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <RequestCard req={item} activeRatingId={activeRatingId} ratingValue={ratingValue} ratingComment={ratingComment} onCancel={handleCancel} onRate={handleRate} onSetActiveRatingId={setActiveRatingId} onSetRatingValue={setRatingValue} onSetRatingComment={setRatingComment} onClose={onClose} />
                </div>
              );
              if (item.timelineType === 'REQUEST') return null;
              return <MessageBubble key={`msg-${item.id}`} item={item} isGuest={isGuest} mode={mode} onAction={handleBlockAction} />;
            })}
            {/* Quick suggestions after AI response */}
            {lastIsModel && !isLoading && (
              <div className="flex gap-1.5 py-1 overflow-x-auto no-scrollbar pl-10 animate-in fade-in duration-500">
                {suggestions.slice(0, 4).map(s => {
                  const I = s.icon;
                  return (
                    <button
                      key={`s-${s.id}`}
                      onClick={() => handleSend(getSuggestionText(s))}
                      className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-full text-[11px] font-medium text-gray-600 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 transition-all active:scale-95 touch-manipulation"
                    >
                      <I size={12} strokeWidth={2} />{getSuggestionLabel(s)}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
        {isLoading && <TypingIndicator />}
        {/* Status banner inside scroll area */}
        <AiStatusBanner aiStatus={aiStatus} aiStatusConfig={aiStatusConfig} onRetry={retryHealthCheck} />
        <div className="h-1" />
      </div>

      <ChatInputBar input={input} isLoading={isLoading} isGuest={isGuest} placeholder={placeholder} onInputChange={setInput} onSend={() => handleSend()} />
    </div>
  );
};

export default ConciergeChat;
