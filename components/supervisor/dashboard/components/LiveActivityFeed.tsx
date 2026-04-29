import React from 'react';
import { Utensils, Sparkles, Car, Waves, User as UserIcon, Inbox } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { ActivityItem } from '../types';

interface Props {
    activity: ActivityItem[];
}

const iconMap: Record<string, { icon: React.ElementType; cls: string }> = {
    DINING: { icon: Utensils, cls: 'text-orange-500 bg-orange-50' },
    SPA: { icon: Sparkles, cls: 'text-purple-500 bg-purple-50' },
    BUGGY: { icon: Car, cls: 'text-emerald-500 bg-emerald-50' },
    POOL: { icon: Waves, cls: 'text-blue-500 bg-blue-50' },
    BUTLER: { icon: UserIcon, cls: 'text-slate-500 bg-slate-50' },
};

const statusCls = (s: string) => {
    if (s === 'PENDING' || s === 'SEARCHING') return 'text-amber-700 bg-amber-50';
    if (s === 'CONFIRMED' || s === 'ARRIVING' || s === 'ASSIGNED') return 'text-blue-700 bg-blue-50';
    if (s === 'COMPLETED' || s === 'ON_TRIP') return 'text-green-700 bg-green-50';
    return 'text-gray-600 bg-gray-50';
};

const STATUS_LABELS: Record<string, string> = {
    PENDING: 'sv_status_pending',
    SEARCHING: 'sv_status_searching',
    ASSIGNED: 'sv_status_assigned',
    ARRIVING: 'sv_status_arriving',
    ON_TRIP: 'sv_status_on_trip',
    CONFIRMED: 'sv_status_confirmed',
    COMPLETED: 'sv_status_completed',
    CANCELLED: 'sv_status_cancelled',
};

const LiveActivityFeed: React.FC<Props> = ({ activity }) => {
    const { t } = useTranslation();

    return (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden flex flex-col">
            <div className="px-3 py-2 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-sm font-bold text-gray-900">{t('sv_live_activity')}</h3>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    {t('sv_live')}
                </span>
            </div>

            <div className="overflow-y-auto p-2 space-y-1 custom-scrollbar overscroll-contain max-h-52">
                {activity.length === 0 ? (
                    <div className="flex items-center justify-center py-4 text-gray-400">
                        <Inbox size={20} className="mr-2" />
                        <p className="text-sm">{t('sv_no_activity')}</p>
                    </div>
                ) : (
                    activity.map((item) => {
                        const entry = iconMap[item.type];
                        const Icon = entry?.icon;
                        return (
                            <div key={item.id} className="flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-gray-50 min-h-[40px]">
                                {Icon && <div className={`p-1.5 rounded-md ${entry.cls} shrink-0`}><Icon size={14} /></div>}
                                <span className="text-xs font-semibold text-gray-900 shrink-0">{item.roomNumber}</span>
                                <p className="text-xs text-gray-500 truncate flex-1 min-w-0">{item.details}</p>
                                <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${statusCls(item.status)}`}>
                                    {STATUS_LABELS[item.status] ? t(STATUS_LABELS[item.status]) : item.status}
                                </span>
                                <span className="text-xs font-mono text-gray-400 shrink-0">
                                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default LiveActivityFeed;
