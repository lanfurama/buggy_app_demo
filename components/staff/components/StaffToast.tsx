import React from 'react';
import { Toast } from '../types';
import { CheckCircle, AlertCircle } from 'lucide-react';

export const StaffToast: React.FC<{ toasts: Toast[]; onRemove: (id: string) => void }> = ({ toasts, onRemove }) => (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[200000] flex flex-col gap-2 pointer-events-none w-full max-w-sm px-4">
        {toasts.map(t => (
            <div key={t.id} className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold text-white pointer-events-auto border border-white/20 animate-in slide-in-from-top-4 ${t.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
                {t.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                <span className="flex-1">{t.message}</span>
                <button onClick={() => onRemove(t.id)} className="opacity-70 hover:opacity-100 text-lg leading-none p-1">×</button>
            </div>
        ))}
    </div>
);
