import React from 'react';
import { X, Loader2, Navigation } from 'lucide-react';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { LocationFormState } from '../types';

interface LocationFormProps {
    formData: LocationFormState;
    onChange: (data: LocationFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isCapturingGps: boolean;
    gpsError: string | null;
    onCaptureGps: () => void;
    isEdit: boolean;
}

export const LocationForm: React.FC<LocationFormProps> = ({
    formData, onChange, onSave, onCancel, isSaving, isCapturingGps, gpsError, onCaptureGps, isEdit
}) => {
    const { t } = useTranslation();

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onCancel}>
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-2xl p-6 md:p-8 relative max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <button onClick={onCancel} className="absolute top-4 right-4 text-gray-500 p-2 rounded-lg"><X size={20} /></button>
                <div className="mb-6">
                    <h3 className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-teal-700 bg-clip-text text-transparent mb-2">
                        {isEdit ? t('admin_edit_location') : t('admin_add_location')}
                    </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">{t('admin_location_name')}</label>
                        <input type="text" className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 outline-none" value={formData.name} onChange={e => onChange({ ...formData, name: e.target.value })} placeholder="e.g. Main Pool, Beach Bar" />
                    </div>
                    <div className="col-span-1 md:col-span-2">
                        <button type="button" onClick={onCaptureGps} disabled={isCapturingGps} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-emerald-300 bg-emerald-50 text-emerald-700 text-sm font-semibold disabled:opacity-60">
                            {isCapturingGps ? <><Loader2 size={15} className="animate-spin" /> Detecting...</> : <><Navigation size={15} /> Use current GPS</>}
                        </button>
                        {gpsError && <p className="mt-1.5 text-xs text-red-600">{gpsError}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Latitude (-90 to 90)</label>
                        <input type="number" step="any" min="-90" max="90" className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm font-mono" value={formData.lat} onChange={e => { const v = parseFloat(e.target.value); if (!isNaN(v) && v >= -90 && v <= 90) onChange({ ...formData, lat: v }); else if (e.target.value === '' || e.target.value === '-') onChange({ ...formData, lat: 0 }); }} />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Longitude (-180 to 180)</label>
                        <input type="number" step="any" min="-180" max="180" className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm font-mono" value={formData.lng} onChange={e => { const v = parseFloat(e.target.value); if (!isNaN(v) && v >= -180 && v <= 180) onChange({ ...formData, lng: v }); else if (e.target.value === '' || e.target.value === '-') onChange({ ...formData, lng: 0 }); }} />
                    </div>
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                        <select className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm" value={formData.type} onChange={e => onChange({ ...formData, type: e.target.value as any })}>
                            <option value="VILLA">{t('admin_filter_villa')}</option>
                            <option value="FACILITY">{t('admin_filter_facility')}</option>
                            <option value="RESTAURANT">{t('admin_filter_restaurant')}</option>
                        </select>
                    </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                    <button onClick={onCancel} className="px-6 py-3 rounded-xl text-sm font-semibold bg-gray-100 text-gray-700">{t('admin_cancel')}</button>
                    <button onClick={onSave} disabled={isSaving} className="px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg disabled:opacity-70 flex items-center gap-2">
                        {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isEdit ? t('admin_update') : t('admin_create')}
                    </button>
                </div>
            </div>
        </div>
    );
};
