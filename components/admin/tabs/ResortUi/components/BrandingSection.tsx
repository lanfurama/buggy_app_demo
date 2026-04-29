import React from 'react';
import { Type, Palette } from 'lucide-react';
import { BrandingDraft, ThemeDraft } from '../types';
import { SectionHeader, Field, inputCls, selectCls, SaveBtn } from './shared';
import { THEME_COLORS } from '../constants';

interface BrandingSectionProps {
    open: boolean;
    onToggle: () => void;
    branding: BrandingDraft;
    setBranding: React.Dispatch<React.SetStateAction<BrandingDraft>>;
    theme: ThemeDraft;
    setTheme: React.Dispatch<React.SetStateAction<ThemeDraft>>;
    onSave: () => void;
    saving: boolean;
}

export const BrandingSection: React.FC<BrandingSectionProps> = ({ open, onToggle, branding, setBranding, theme, setTheme, onSave, saving }) => (
    <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden mb-3">
        <SectionHeader icon={Type} title="Branding & Theme" open={open} onToggle={onToggle} />
        {open && (
            <div className="px-5 pb-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Resort Name"><input className={inputCls} value={branding.resort_name} onChange={e => setBranding(p => ({ ...p, resort_name: e.target.value }))} /></Field>
                    <Field label="Resort Full Name"><input className={inputCls} value={branding.resort_full_name} onChange={e => setBranding(p => ({ ...p, resort_full_name: e.target.value }))} /></Field>
                    <Field label="Địa điểm"><input className={inputCls} value={branding.location_name} onChange={e => setBranding(p => ({ ...p, location_name: e.target.value }))} /></Field>
                    <Field label="Logo URL">
                        <input className={inputCls} type="url" value={branding.logo_url} onChange={e => setBranding(p => ({ ...p, logo_url: e.target.value }))} />
                        {branding.logo_url && <img src={branding.logo_url} alt="logo" className="mt-1.5 h-10 object-contain" />}
                    </Field>
                </div>
                <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs font-bold text-gray-600 uppercase mb-3 flex items-center gap-1.5"><Palette size={14} className="text-emerald-600" /> Theme Colors</p>
                    <div className="grid grid-cols-3 gap-3">
                        {(['primary', 'secondary', 'accent'] as const).map(k => (
                            <Field key={k} label={k}><select className={selectCls} value={theme[k]} onChange={e => setTheme(p => ({ ...p, [k]: e.target.value }))}>
                                {THEME_COLORS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select></Field>
                        ))}
                    </div>
                </div>
                <div className="flex justify-end pt-2 border-t border-gray-100"><SaveBtn onClick={onSave} saving={saving} /></div>
            </div>
        )}
    </div>
);
