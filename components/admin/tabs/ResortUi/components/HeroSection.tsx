import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { HeroDraft } from '../types';
import { SectionHeader, Field, inputCls, selectCls, SaveBtn } from './shared';
import { SCRIM_OPTIONS } from '../constants';

interface HeroSectionProps {
    open: boolean;
    onToggle: () => void;
    hero: HeroDraft;
    setHero: React.Dispatch<React.SetStateAction<HeroDraft>>;
    onSave: () => void;
    saving: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ open, onToggle, hero, setHero, onSave, saving }) => (
    <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden mb-3">
        <SectionHeader icon={ImageIcon} title="Hero Banner" open={open} onToggle={onToggle} />
        {open && (
            <div className="px-5 pb-5 space-y-4">
                <Field label="Ảnh chính"><input className={inputCls} type="url" value={hero.primaryImageUrl} onChange={e => setHero(p => ({ ...p, primaryImageUrl: e.target.value }))} />
                    {hero.primaryImageUrl && <img src={hero.primaryImageUrl} alt="preview" className="mt-2 w-full max-h-40 object-cover rounded-xl border" />}
                </Field>
                <Field label="Ảnh overlay"><input className={inputCls} type="url" value={hero.overlayImageUrl} onChange={e => setHero(p => ({ ...p, overlayImageUrl: e.target.value }))} />
                    {hero.overlayImageUrl && <img src={hero.overlayImageUrl} alt="preview" className="mt-2 w-full max-h-32 object-cover rounded-xl border" />}
                </Field>
                <Field label="Overlay Scrim"><select className={selectCls} value={hero.overlayScrimClass} onChange={e => setHero(p => ({ ...p, overlayScrimClass: e.target.value }))}>
                    {SCRIM_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select></Field>
                <Field label="Fallback Image URLs (mỗi dòng 1 URL)"><textarea className={inputCls + ' resize-none'} rows={3} value={hero.fallbackImageUrls.join('\n')} onChange={e => setHero(p => ({ ...p, fallbackImageUrls: e.target.value.split('\n').filter(Boolean) }))} /></Field>
                <div className="flex justify-end pt-2 border-t border-gray-100"><SaveBtn onClick={onSave} saving={saving} /></div>
            </div>
        )}
    </div>
);
