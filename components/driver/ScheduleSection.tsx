import React from 'react';
import { Calendar } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { DriverSchedule } from '../../services/dataService';

interface ScheduleSectionProps {
    schedules: DriverSchedule[];
}

export const ScheduleSection: React.FC<ScheduleSectionProps> = React.memo(({ schedules }) => {
    const { t } = useTranslation();
    if (schedules.length === 0) return null;

    const todayStr = new Date().toISOString().split('T')[0];

    return (
        <div className="mx-3 mt-3 rounded-[16px] bg-white border border-black/5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="flex items-center gap-2 px-3.5 py-3 border-b border-gray-100">
                <div className="w-7 h-7 rounded-full bg-[#0a0a0a] flex items-center justify-center">
                    <Calendar size={13} className="text-white" strokeWidth={2.25} />
                </div>
                <h3 className="font-barlow font-semibold text-[13px] text-[#0a0a0a] tracking-tight">
                    {t('driver_schedule_title')}
                </h3>
            </div>
            <div className="divide-y divide-gray-50 max-h-[220px] overflow-y-auto overscroll-contain">
                {schedules.slice(0, 7).map(schedule => {
                    const scheduleDate = new Date(schedule.date);
                    const isToday = scheduleDate.toISOString().split('T')[0] === todayStr;
                    return (
                        <div
                            key={schedule.id}
                            className={`flex items-center justify-between px-3.5 py-3 gap-2 ${isToday ? 'bg-emerald-50/60' : ''}`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                {isToday && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />}
                                <span className={`font-barlow text-[12px] font-medium min-w-[90px] tracking-tight ${isToday ? 'text-emerald-900 font-semibold' : 'text-gray-600'}`}>
                                    {scheduleDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                </span>
                                {schedule.is_day_off ? (
                                    <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded-full font-barlow text-[10px] font-semibold border border-red-200 uppercase tracking-[0.1em]">
                                        {t('driver_day_off_badge')}
                                    </span>
                                ) : (
                                    <span className={`px-2 py-0.5 rounded-full font-barlow text-[10px] font-semibold whitespace-nowrap tabular-nums tracking-tight ${isToday ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-gray-50 text-gray-600 border border-gray-200'}`}>
                                        {schedule.shift_start?.substring(0, 5)} – {schedule.shift_end?.substring(0, 5)}
                                    </span>
                                )}
                            </div>
                            {isToday && (
                                <span className="font-barlow text-[10px] font-bold text-emerald-700 uppercase tracking-[0.15em] flex-shrink-0">
                                    {t('driver_today_badge')}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
});
