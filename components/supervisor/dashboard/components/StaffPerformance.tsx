import React from 'react';
import { Utensils, Sparkles, Waves, User as UserIcon, Clock, AlertCircle } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { DeptServiceStat } from '../types';

interface Props {
    deptStats: DeptServiceStat[];
}

const msToMinRounded = (ms: number) => (ms > 0 ? Math.max(1, Math.round(ms / 60000)) : null);

const deptMeta: Record<string, { icon: React.ElementType; cls: string }> = {
    DINING: { icon: Utensils, cls: 'text-orange-500 bg-orange-50' },
    SPA: { icon: Sparkles, cls: 'text-purple-500 bg-purple-50' },
    POOL: { icon: Waves, cls: 'text-blue-500 bg-blue-50' },
    BUTLER: { icon: UserIcon, cls: 'text-slate-600 bg-slate-50' },
};

const deptTransKey: Record<string, string> = {
    DINING: 'sv_dining',
    SPA: 'sv_spa',
    POOL: 'sv_pool',
    BUTLER: 'sv_butler',
};

const respColor = (ms: number) => {
    if (ms <= 0) return 'text-gray-400';
    const min = ms / 60000;
    if (min <= 3) return 'text-emerald-600';
    if (min <= 8) return 'text-amber-600';
    return 'text-red-600';
};

const StaffPerformance: React.FC<Props> = ({ deptStats }) => {
    const { t } = useTranslation();

    const fastest = deptStats
        .filter((d) => d.avgResponseTime > 0)
        .sort((a, b) => a.avgResponseTime - b.avgResponseTime)[0];

    return (
        <div className="bg-white rounded-lg border border-black/5 shadow-sm overflow-hidden">
            <div className="px-3 py-2 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-900">{t('sv_staff_performance')}</h3>
            </div>

            {deptStats.length === 0 ? (
                <p className="text-sm text-gray-400 py-3 text-center">{t('sv_no_data')}</p>
            ) : (
                <div className="divide-y divide-gray-100">
                    {deptStats.map((dept) => {
                        const meta = deptMeta[dept.department];
                        const Icon = meta?.icon;
                        const respMin = msToMinRounded(dept.avgResponseTime);
                        const compMin = msToMinRounded(dept.avgCompletionTime);
                        const isFastest = fastest && dept.department === fastest.department;

                        return (
                            <div key={dept.department} className="flex items-center gap-3 px-3 py-2.5">
                                {Icon && (
                                    <div className={`p-1.5 rounded-md ${meta.cls}`}>
                                        <Icon size={16} />
                                    </div>
                                )}
                                <div className="flex flex-col min-w-[3.5rem] shrink-0">
                                    <span className="text-sm font-semibold text-gray-900">
                                        {t(deptTransKey[dept.department])}
                                    </span>
                                    {isFastest && (
                                        <span className="text-[10px] font-semibold text-emerald-600 mt-0.5">
                                            {t('sv_staff_fastest')}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 ml-auto text-xs tabular-nums">
                                    <div className="text-center">
                                        <span className="font-bold text-gray-900">{dept.totalHandled}</span>
                                        <span className="text-gray-400 ml-0.5">{t('sv_staff_handled')}</span>
                                    </div>
                                    <div className="text-center">
                                        <Clock size={12} className="inline mr-0.5 text-gray-400" />
                                        <span className={`font-bold ${respColor(dept.avgResponseTime)}`}>
                                            {respMin != null ? `${respMin}${t('sv_min_short')}` : '—'}
                                        </span>
                                    </div>
                                    <div className="text-center">
                                        <span className="font-bold text-gray-900">
                                            {dept.completionRate > 0 ? `${dept.completionRate.toFixed(0)}%` : '—'}
                                        </span>
                                    </div>
                                    {dept.totalPending > 0 && (
                                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                            <AlertCircle size={10} />
                                            {dept.totalPending}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default StaffPerformance;
