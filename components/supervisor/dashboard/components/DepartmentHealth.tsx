import React from 'react';
import { Utensils, Sparkles, Waves, User as UserIcon } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface Props {
    pendingDining: number;
    pendingSpa: number;
    pendingPool: number;
    pendingButler: number;
}

const DepartmentHealth: React.FC<Props> = ({ pendingDining, pendingSpa, pendingPool, pendingButler }) => {
    const { t } = useTranslation();

    const getStatus = (count: number) => {
        if (count === 0) return { cls: 'text-green-700 bg-green-50', text: t('sv_idle') };
        if (count < 3) return { cls: 'text-emerald-700 bg-emerald-50', text: t('sv_ok') };
        if (count < 6) return { cls: 'text-amber-700 bg-amber-50', text: t('sv_busy') };
        return { cls: 'text-red-700 bg-red-50', text: t('sv_overload') };
    };

    const depts = [
        { name: t('sv_dining'), icon: Utensils, count: pendingDining },
        { name: t('sv_spa'), icon: Sparkles, count: pendingSpa },
        { name: t('sv_pool'), icon: Waves, count: pendingPool },
        { name: t('sv_butler'), icon: UserIcon, count: pendingButler },
    ];

    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {depts.map((d) => {
                const status = getStatus(d.count);
                return (
                    <div key={d.name} className="bg-white px-3 py-2.5 rounded-lg border border-gray-200 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <d.icon size={18} className="text-gray-400 shrink-0" />
                            <div>
                                <div className="text-sm font-medium text-gray-700">{d.name}</div>
                                <div className="text-lg font-bold text-gray-900">{d.count}</div>
                            </div>
                        </div>
                        <span className={`text-xs font-semibold px-2 py-1 rounded-md ${status.cls}`}>
                            {status.text}
                        </span>
                    </div>
                );
            })}
        </div>
    );
};

export default DepartmentHealth;
