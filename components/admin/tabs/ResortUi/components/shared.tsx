import React from 'react';
import { ChevronDown, ChevronRight, Loader2, Save } from 'lucide-react';
import { ICON_NAMES } from '../constants';
import { UiAsset } from '../types';

export const inputCls = 'w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white text-gray-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none';
export const selectCls = inputCls + ' cursor-pointer';

export const Field = ({ label, children }: { key?: React.Key; label: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-xs font-bold text-gray-600 uppercase tracking-wide mb-1.5">{label}</label>
    {children}
  </div>
);

export const AssetField = ({ label, value, onChange, disabled }: { key?: React.Key; label: string; value: UiAsset; onChange: (v: UiAsset) => void; disabled?: boolean; }) => (
  <Field label={label}>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <select value={value.iconName || ''} onChange={e => onChange({ ...value, iconName: e.target.value })} disabled={disabled} className={selectCls}>
        <option value="">— Chọn icon —</option>
        {ICON_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
      </select>
      <input type="url" value={value.imageUrl || ''} onChange={e => onChange({ ...value, imageUrl: e.target.value || undefined })} disabled={disabled} placeholder="Image URL" className={inputCls} />
    </div>
    {value.imageUrl && <img src={value.imageUrl} alt="preview" className="mt-1.5 h-8 w-8 rounded object-cover border border-gray-200" />}
  </Field>
);

export const SectionHeader = ({ icon: Icon, title, open, onToggle }: { icon: React.ElementType; title: string; open: boolean; onToggle: () => void; }) => (
  <button type="button" onClick={onToggle} className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors">
    <div className="flex items-center gap-2.5"><Icon size={18} className="text-emerald-600" /><span className="font-bold text-gray-800 text-sm">{title}</span></div>
    {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
  </button>
);

export const SaveBtn = ({ onClick, saving, label = 'Lưu' }: { onClick: () => void; saving: boolean; label?: string }) => (
  <button onClick={onClick} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl text-sm font-semibold shadow disabled:opacity-60">
    {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}{label}
  </button>
);
