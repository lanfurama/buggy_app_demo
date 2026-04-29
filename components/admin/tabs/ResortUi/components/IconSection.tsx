import React from 'react';
import { SectionHeader, AssetField, SaveBtn } from './shared';

interface IconSectionProps {
    icon: React.ElementType;
    title: string;
    open: boolean;
    onToggle: () => void;
    keys: readonly string[];
    labels: Record<string, string>;
    values: Record<string, any>;
    onChange: (key: string, val: any) => void;
    onSave: () => void;
    saving: boolean;
    description?: string;
}

export const IconSection: React.FC<IconSectionProps> = ({ icon, title, open, onToggle, keys, labels, values, onChange, onSave, saving, description }) => (
    <div className="bg-white rounded-2xl shadow border border-gray-200 overflow-hidden mb-3">
        <SectionHeader icon={icon} title={title} open={open} onToggle={onToggle} />
        {open && (
            <div className="px-5 pb-5 space-y-4">
                {description && <p className="text-xs text-gray-500">{description}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {keys.map(k => (
                        <AssetField key={k} label={labels[k] || k} value={values[k] || {}} onChange={v => onChange(k, v)} />
                    ))}
                </div>
                <div className="flex justify-end pt-2 border-t border-gray-100"><SaveBtn onClick={onSave} saving={saving} /></div>
            </div>
        )}
    </div>
);
