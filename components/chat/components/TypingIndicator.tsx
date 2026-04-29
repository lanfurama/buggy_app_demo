import React from 'react';
import { Sparkles } from 'lucide-react';

export const TypingIndicator: React.FC = () => (
  <div className="flex items-start animate-in fade-in duration-300">
    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5">
      <Sparkles size={14} className="text-white" />
    </div>
    <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '200ms' }} />
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '400ms' }} />
      </div>
    </div>
  </div>
);
