import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { MenuItem } from '../../../../../types';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { getLocalizedField } from '../../../../../utils/i18nUtils';

interface MenuTableProps {
    menu: MenuItem[];
    onEdit: (item: MenuItem) => void;
    onDelete: (id: string) => void;
}

export const MenuTable: React.FC<MenuTableProps> = ({ menu, onEdit, onDelete }) => {
    const { t } = useTranslation();

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th className="p-4 text-sm font-semibold text-gray-600">{t('admin_col_item_details')}</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">{t('admin_category')}</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right">{t('admin_col_price')}</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right"></th>
                    </tr>
                </thead>
                <tbody>
                    {menu.map((item) => (
                        <tr key={item.id} className="border-b border-gray-100 bg-white hover:bg-gray-50/50 transition-colors">
                            <td className="p-4">
                                <div className="font-medium text-gray-800">{getLocalizedField(item.name, 'en')}</div>
                                <div className="text-xs text-gray-400 line-clamp-1">{getLocalizedField(item.description, 'en')}</div>
                                {item.translations && (
                                    <div className="text-[10px] text-emerald-600 mt-0.5">
                                        {t('admin_translated_languages').replace('{n}', String(Object.keys(item.translations).length))}
                                    </div>
                                )}
                            </td>
                            <td className="p-4 text-sm">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${
                                    item.category === 'Dining' ? 'bg-orange-100 text-orange-700' :
                                    item.category === 'Spa' ? 'bg-purple-100 text-purple-700' :
                                    item.category === 'Pool' ? 'bg-blue-100 text-blue-700' :
                                    'bg-amber-100 text-amber-700'
                                }`}>
                                    {item.category}
                                </span>
                            </td>
                            <td className="p-4 text-right text-sm font-bold text-emerald-600">
                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                            </td>
                            <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-1">
                                    <button onClick={() => onEdit(item)} className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg transition-colors" title="Edit">
                                        <Pencil size={16} />
                                    </button>
                                    <button onClick={() => onDelete(item.id)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
