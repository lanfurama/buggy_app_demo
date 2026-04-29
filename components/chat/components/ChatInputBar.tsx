import React, { useRef, useCallback, useEffect } from 'react';
import { Send } from 'lucide-react';

interface Props {
  input: string;
  isLoading: boolean;
  isGuest: boolean;
  placeholder: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
}

const MAX_ROWS = 4;
const LINE_HEIGHT = 22;
const BASE_HEIGHT = 46;

export const ChatInputBar: React.FC<Props> = ({ input, isLoading, isGuest, placeholder, onInputChange, onSend }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = `${BASE_HEIGHT}px`;
    const maxH = BASE_HEIGHT + LINE_HEIGHT * (MAX_ROWS - 1);
    el.style.height = `${Math.min(el.scrollHeight, maxH)}px`;
  }, []);

  useEffect(() => { autoResize(); }, [input, autoResize]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const canSend = input.trim().length > 0 && !isLoading;

  return (
    <div
      className="flex-shrink-0 bg-white border-t border-gray-100 px-3 pt-2 z-10"
      style={{ paddingBottom: isGuest ? 'max(0.5rem, env(safe-area-inset-bottom))' : '0.5rem' }}
    >
      <div className="flex items-end gap-2 max-w-4xl mx-auto">
        <div className="flex-1 relative min-w-0">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            disabled={isLoading}
            className="w-full resize-none bg-gray-50 rounded-2xl pl-4 pr-14 py-3 text-[15px] leading-snug text-gray-900 outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/20 transition-all border border-gray-200 focus:border-emerald-400 placeholder:text-gray-400 disabled:opacity-50"
            style={{ height: `${BASE_HEIGHT}px` }}
          />
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            className={`absolute right-1.5 bottom-1.5 w-10 h-10 shrink-0 rounded-xl flex items-center justify-center transition-all active:scale-90 touch-manipulation ${
              canSend
                ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                : 'bg-gray-100 text-gray-300'
            }`}
          >
            <Send size={18} className={canSend ? 'translate-x-px -translate-y-px' : ''} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
