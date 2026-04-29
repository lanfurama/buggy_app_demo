import React, { useState } from 'react';
import { Building2, X as XIcon, Palette, Loader2, Plus } from 'lucide-react';
import { ResortUiConfigRow } from '../../../../../types';
import { THEME_COLORS } from '../constants';
import { resortUiService } from '../services/resortUiService';

interface AddResortModalProps {
    onClose: () => void;
    onCreated: (cfg: ResortUiConfigRow) => void;
}

const EMPTY_NEW_RESORT = {
    resort_id: '', resort_name: '', resort_full_name: '', location_name: '',
    logo_url: '', favicon_url: '', app_id: '', app_name: '',
    coordinates: { lat: 0, lng: 0 },
    theme: { primary: 'emerald', secondary: 'amber', accent: 'stone' },
};

export const AddResortModal: React.FC<AddResortModalProps> = ({ onClose, onCreated }) => {
    const [form, setForm] = useState(EMPTY_NEW_RESORT);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleCreate = async () => {
        if (!form.resort_id.trim() || !form.resort_name.trim()) { setError('ID and Name are required'); return; }
        setSaving(true); setError('');
        try {
            const created = await resortUiService.create({ ...form, guest_ui: {}, service_menu: {}, is_active: false } as any);
            onCreated(created);
        } catch (e: any) { setError(e?.message || 'Error creating config'); }
        finally { setSaving(false); }
    };

    const inputCls = 'w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-500';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <div className="flex items-center gap-2"><Building2 size={18} className="text-emerald-600" /><span className="font-bold text-gray-800">Thêm Resort Config</span></div>
                    <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500"><XIcon size={18} /></button>
                </div>
                <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
                    {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-2">{error}</div>}
                    <div className="grid grid-cols-2 gap-4">
                        <div><label className="block text-xs font-bold text-gray-600 mb-1">Resort ID *</label><input className={inputCls} value={form.resort_id} onChange={e => setForm(p => ({ ...p, resort_id: e.target.value.toLowerCase().replace(/\s+/g, '_') }))} /></div>
                        <div><label className="block text-xs font-bold text-gray-600 mb-1">Resort Name *</label><input className={inputCls} value={form.resort_name} onChange={e => setForm(p => ({ ...p, resort_name: e.target.value }))} /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-gray-600 mb-1">Logo URL</label><input className={inputCls} value={form.logo_url} onChange={e => setForm(p => ({ ...p, logo_url: e.target.value }))} /></div>
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                        <p className="text-xs font-bold text-gray-500 mb-3 flex items-center gap-1.5"><Palette size={13} /> Theme Colors</p>
                        <div className="grid grid-cols-3 gap-3">
                            {(['primary', 'secondary', 'accent'] as const).map(k => (
                                <div key={k}><label className="text-[10px] font-bold text-gray-500 uppercase">{k}</label>
                                    <select className={inputCls} value={form.theme[k]} onChange={e => setForm(p => ({ ...p, theme: { ...p.theme, [k]: e.target.value } }))}>
                                        {THEME_COLORS.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select></div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="flex justify-end gap-2 px-6 py-4 border-t bg-gray-50">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">Huỷ</button>
                    <button onClick={handleCreate} disabled={saving} className="bg-emerald-600 text-white px-5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2">
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Tạo Config
                    </button>
                </div>
            </div>
        </div>
    );
};
