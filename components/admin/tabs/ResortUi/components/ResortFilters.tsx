import React, { useState, useRef, useEffect } from 'react';
import { Paintbrush, Plus, RefreshCw, ChevronDown, Check, Loader2 } from 'lucide-react';
import { ResortUiConfigRow } from '../../../../../types';

interface ResortFiltersProps {
    configs: ResortUiConfigRow[];
    selectedId: string;
    onSelect: (id: string) => void;
    onAddClick: () => void;
    onRefresh: () => void;
    activating: boolean;
}

export const ResortFilters: React.FC<ResortFiltersProps> = ({ configs, selectedId, onSelect, onAddClick, onRefresh, activating }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const current = configs.find(c => c.resort_id === selectedId);

    useEffect(() => {
        const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
    }, []);

    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-5 gap-3">
            <div>
                <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Paintbrush className="text-emerald-600 flex-shrink-0" size={22} />
                    Giao diện khách
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-0.5">Tuỳ chỉnh giao diện toàn bộ luồng guest</p>
            </div>
            <div className="flex items-center gap-2">
                <div ref={ref} className="relative">
                    <button onClick={() => setOpen(!open)} className="flex items-center gap-2 border-2 border-gray-200 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 bg-white hover:border-emerald-400 outline-none min-w-[180px]">
                        {activating ? <Loader2 size={14} className="animate-spin text-emerald-600" /> : <span className={`w-2 h-2 rounded-full ${current?.is_active ? 'bg-emerald-500' : 'bg-gray-300'}`} />}
                        <span className="flex-1 text-left truncate">{current?.resort_name || 'Chọn resort'}</span>
                        <ChevronDown size={14} className="text-gray-400" />
                    </button>
                    {open && (
                        <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-20">
                            {configs.map(c => (
                                <button key={c.resort_id} onClick={() => { onSelect(c.resort_id); setOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-emerald-50 transition-colors ${selectedId === c.resort_id ? 'bg-emerald-50' : ''}`}>
                                    <span className={`w-2 h-2 rounded-full ${c.is_active ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                                    <div className="flex-1 text-left"><span className="font-medium text-gray-800">{c.resort_name}</span>{c.is_active && <span className="ml-2 text-xs text-emerald-600 font-semibold">● Active</span>}</div>
                                    {selectedId === c.resort_id && !c.is_active && <Check size={14} className="text-emerald-500" />}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <button onClick={onAddClick} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-sm font-semibold transition-colors"><Plus size={16} /> Thêm</button>
                <button onClick={onRefresh} className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"><RefreshCw size={18} /></button>
            </div>
        </div>
    );
};
