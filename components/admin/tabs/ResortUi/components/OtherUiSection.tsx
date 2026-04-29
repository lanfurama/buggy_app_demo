import React from 'react';
import { Monitor, LogOut, Bell, Car } from 'lucide-react';
import { OtherUiDraft } from '../types';
import { SectionHeader, AssetField, SaveBtn } from './shared';

interface OtherUiSectionProps {
    open: boolean;
    onToggle: () => void;
    data: OtherUiDraft;
    onChange: (key: keyof OtherUiDraft, val: any) => void;
    onSave: () => void;
    saving: boolean;
}

export const OtherUiSection: React.FC<OtherUiSectionProps> = ({ open, onToggle, data, onChange, onSave, saving }) => (
    <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden mb-3">
        <SectionHeader icon={Monitor} title="Other UI Elements" open={open} onToggle={onToggle} />
        {open && (
            <div className="px-5 pb-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-4">
                        <p className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1.5"><LogOut size={13} /> Header</p>
                        <AssetField label="Nút Logout" value={data.headerLogout} onChange={v => onChange('headerLogout', v)} />
                    </div>
                    <div className="space-y-4">
                        <p className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1.5"><Bell size={13} /> Notification</p>
                        <AssetField label="Chuông thông báo" value={data.notifBell} onChange={v => onChange('notifBell', v)} />
                    </div>
                    <div className="space-y-4">
                        <p className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1.5"><Car size={13} /> Buggy UI</p>
                        <AssetField label="Icon xe buggy" value={data.buggycar} onChange={v => onChange('buggycar', v)} />
                        <AssetField label="Icon navigation" value={data.buggyNav} onChange={v => onChange('buggyNav', v)} />
                    </div>
                </div>
                <div className="flex justify-end pt-2 border-t border-gray-100"><SaveBtn onClick={onSave} saving={saving} /></div>
            </div>
        )}
    </div>
);
