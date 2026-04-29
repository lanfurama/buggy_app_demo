import React, { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Send, Trash2, Loader2 } from 'lucide-react';
import { Message } from '../types';
import { ChatbotConfig } from '../../ProviderTab/types';

interface ChatPreviewProps {
  messages: Message[];
  sending: boolean;
  activeConfig: ChatbotConfig | null;
  knowledgeCount: number;
  onSend: (text: string) => void;
  onClear: () => void;
}

export const ChatPreview: React.FC<ChatPreviewProps> = ({
  messages, sending, activeConfig, knowledgeCount, onSend, onClear,
}) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || sending) return;
    onSend(input.trim());
    setInput('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-2xl">
      {/* Config banner */}
      <div className="px-3 py-2 bg-slate-800/50 border-b border-slate-700/50 flex items-center justify-between">
        {activeConfig ? (
          <span className="text-[11px] text-slate-400">
            <span className="font-bold text-emerald-400">{activeConfig.label ?? activeConfig.provider}</span>
            {' · '}<span className="capitalize">{activeConfig.provider}</span>
            {' · '}{activeConfig.model ?? '—'}
            {' · '}<span className="font-semibold text-slate-300">{knowledgeCount} KB items</span>
          </span>
        ) : (
          <span className="text-[11px] text-amber-500 font-medium flex items-center gap-1">
            <span className="text-sm">⚠️</span> No active config — set one in AI Provider tab
          </span>
        )}
        <button onClick={onClear} className="text-[11px] text-slate-500 hover:text-slate-300 flex items-center gap-1 ml-4 transition-colors">
          <Trash2 size={11} /> Clear
        </button>
      </div>

      {/* Messages */}
      <div className="h-96 overflow-y-auto p-3 space-y-3 bg-slate-900/50">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-40 py-10">
            <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-3">
              <Send size={20} className="text-slate-400 -rotate-45" />
            </div>
            <p className="text-center text-slate-400 text-sm">Send a message to test your chatbot</p>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[85%]`}>
              <div className={`px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                  : 'bg-slate-800 text-slate-100 border border-slate-700 shadow-sm'
              }`}>
                <div className="flex gap-2">
                  <span className="mt-0.5 opacity-80">{msg.role === 'user' ? '👤' : '🤖'}</span>
                  <span className="whitespace-pre-wrap">{msg.text}</span>
                </div>
              </div>
              {msg.role === 'bot' && (msg.latencyMs != null || msg.model) && (
                <p className="text-[10px] text-slate-500 mt-1 ml-2 flex gap-2">
                  {msg.latencyMs != null && <span className="flex items-center gap-0.5">⏱ {msg.latencyMs}ms</span>}
                  {msg.model && <span className="opacity-60">| {msg.model}</span>}
                </p>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-slate-800 border border-slate-700 shadow-sm px-3 py-2 rounded-2xl">
              <Loader2 size={14} className="animate-spin text-emerald-400" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-3 bg-slate-800/30 border-t border-slate-800 flex gap-2">
        <input
          className="flex-1 border border-slate-700 rounded-xl px-4 py-2 text-sm bg-slate-900 text-slate-100 focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50 outline-none transition-all placeholder:text-slate-600"
          placeholder="Ask something..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={sending}
        />
        <button
          onClick={handleSend}
          disabled={sending || !input.trim()}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold disabled:opacity-30 hover:bg-emerald-500 transition-all flex items-center gap-2 shadow-lg shadow-emerald-900/20 active:scale-95"
        >
          <Send size={14} /> <span>Send</span>
        </button>
      </div>
    </div>
  );
};
