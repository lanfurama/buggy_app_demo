import React from 'react';
import { Tag, Plus, Calendar, Edit2, Trash2 } from 'lucide-react';
import { Promotion } from '../../../../../types';
import { getLocalizedField } from '../../../../../utils/i18nUtils';

interface PromoTableProps {
    promotions: Promotion[];
    onEdit: (promo: Promotion) => void;
    onDelete: (id: string, title: string) => void;
    onAddFirst: () => void;
}

export const PromoTable: React.FC<PromoTableProps> = ({ promotions, onEdit, onDelete, onAddFirst }) => {
    if (promotions.length === 0) {
        return (
            <div className="bg-white rounded-2xl shadow-sm border-2 border-dashed border-gray-200 p-12 text-center">
                <Tag size={48} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No Promotions Yet</h3>
                <p className="text-sm text-gray-500 mb-4">Create your first promotion to attract more guests</p>
                <button onClick={onAddFirst} className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl font-semibold inline-flex items-center gap-2">
                    <Plus size={18} /> Add Your First Promotion
                </button>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-100">
                {promotions.map((promo) => (
                    <div key={promo.id} className="px-3 py-2.5 md:px-4 md:py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3 bg-white group">
                        <div className="flex items-start gap-2.5 md:gap-3 flex-1 min-w-0">
                            <div className={`flex-shrink-0 w-14 h-14 md:w-16 md:h-16 ${promo.imageColor || 'bg-emerald-500'} rounded-lg flex items-center justify-center text-white font-bold text-[11px] md:text-xs shadow-sm`}>
                                <div className="text-center px-1 leading-tight">{getLocalizedField(promo.discount, 'en') || 'N/A'}</div>
                            </div>
                            <div className="flex-1 min-w-0 py-0.5">
                                <h3 className="font-bold text-base text-gray-900 mb-0.5 leading-snug">{getLocalizedField(promo.title, 'en')}</h3>
                                <p className="text-xs md:text-sm text-gray-600 mb-1 line-clamp-2 leading-snug">{getLocalizedField(promo.description, 'en')}</p>
                                <div className="flex items-center gap-1.5 text-[11px] md:text-xs text-gray-500">
                                    <Calendar size={12} className="text-emerald-600 flex-shrink-0" />
                                    <span className="font-medium truncate">Valid: {getLocalizedField(promo.validUntil, 'en')}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0 self-end sm:self-center">
                            <button onClick={() => onEdit(promo)} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg" title="Edit Promotion">
                                <Edit2 size={16} />
                            </button>
                            <button onClick={() => onDelete(promo.id, getLocalizedField(promo.title, 'en'))} className="p-2 bg-red-50 text-red-600 rounded-lg" title="Delete Promotion">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
