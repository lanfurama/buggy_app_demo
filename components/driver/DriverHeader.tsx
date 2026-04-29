import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Star, LogOut, Pencil } from 'lucide-react';
import NotificationBell from '../NotificationBell';
import { useTranslation } from '../../contexts/LanguageContext';
import { DriverSchedule } from '../../services/dataService';

interface DriverHeaderProps {
    driverInfo: {
        name: string;
        rating: number;
        location: string;
        gpsStatus?: {
            accuracy: number | null;
            isStale: boolean;
            isDenied: boolean;
            isUnavailable: boolean;
        };
    };
    schedules: DriverSchedule[];
    currentDriverId: string | null;
    onLogout: () => void;
    onOpenProfile?: () => void;
}

export const DriverHeader: React.FC<DriverHeaderProps> = React.memo(({
    driverInfo,
    currentDriverId,
    onLogout,
    onOpenProfile
}) => {
    const { language, setLanguage, t } = useTranslation();
    const [confirmLogout, setConfirmLogout] = useState(false);
    const logoutRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!confirmLogout) return;
        const handler = (e: MouseEvent) => {
            if (logoutRef.current && !logoutRef.current.contains(e.target as Node)) {
                setConfirmLogout(false);
            }
        };
        document.addEventListener('mousedown', handler);
        document.addEventListener('touchstart', handler);
        return () => {
            document.removeEventListener('mousedown', handler);
            document.removeEventListener('touchstart', handler);
        };
    }, [confirmLogout]);

    const gpsInfo = useMemo(() => {
        const gps = driverInfo.gpsStatus;
        const denied = !!gps && (gps.isDenied || (gps.isUnavailable && gps.isStale));
        const weak = !!gps && !denied && gps.accuracy !== null && gps.accuracy > 50;
        const label = !gps ? null
            : denied ? t('gps_status_denied')
            : weak ? t('gps_status_weak')
            : null;
        return {
            label,
            dot: denied ? 'bg-red-400' : weak ? 'bg-amber-400' : 'bg-emerald-400',
        };
    }, [driverInfo.gpsStatus, t]);

    const initials = useMemo(() =>
        driverInfo.name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map(w => w[0])
            .join('')
            .toUpperCase(),
        [driverInfo.name]
    );

    return (
        <header
            className="sticky top-0 z-50 px-3 pt-2.5 pb-1.5 bg-gradient-to-b from-[#0a0a0a] via-[#0a0a0a]/95 to-transparent sm:px-4"
            style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
        >
            {/* Floating pill card — rounded-[16px], white/95, subtle shadow */}
            <div className="rounded-[16px] bg-white/95 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.12)] px-2 py-1.5 flex items-center gap-2">
                {/* Avatar */}
                <button
                    type="button"
                    onClick={onOpenProfile}
                    className="flex-shrink-0 active:opacity-75 transition-opacity touch-manipulation"
                    aria-label={t('driver_profile_title')}
                >
                    <div className="relative w-10 h-10">
                        <div className="w-full h-full rounded-full bg-[#0a0a0a] flex items-center justify-center">
                            <span className="font-instrument italic text-white text-[16px] leading-none tracking-tight">
                                {initials || '?'}
                            </span>
                        </div>
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm ring-1 ring-gray-100">
                            <Pencil size={8} className="text-[#0a0a0a]" strokeWidth={2.5} />
                        </div>
                    </div>
                </button>

                {/* Name + rating */}
                <div className="flex-1 min-w-0 flex flex-col justify-center -space-y-0.5">
                    <span className="font-barlow font-semibold text-[14px] text-[#0a0a0a] truncate leading-snug tracking-tight">
                        {driverInfo.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                            <Star size={10} className="text-amber-500 fill-amber-500" />
                            <span className="font-barlow text-[11px] font-semibold text-gray-700 leading-none tabular-nums">
                                {Number.isFinite(driverInfo.rating) ? driverInfo.rating.toFixed(1) : driverInfo.rating}
                            </span>
                        </div>
                        {gpsInfo.label && (
                            <span className="inline-flex items-center gap-1 font-barlow text-[10px] text-gray-500 leading-none">
                                <span className={`w-1.5 h-1.5 rounded-full ${gpsInfo.dot}`} />
                                {gpsInfo.label}
                            </span>
                        )}
                    </div>
                </div>

                {/* Right actions */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                    <div className="flex rounded-full overflow-hidden border border-gray-200 bg-gray-50">
                        <button
                            type="button"
                            onClick={() => setLanguage('en')}
                            className={`px-2.5 py-1.5 font-barlow text-[10px] font-bold touch-manipulation transition-colors ${
                                language === 'en'
                                    ? 'bg-[#0a0a0a] text-white'
                                    : 'text-gray-500 hover:bg-gray-100'
                            }`}
                        >EN</button>
                        <button
                            type="button"
                            onClick={() => setLanguage('vi')}
                            className={`px-2.5 py-1.5 font-barlow text-[10px] font-bold touch-manipulation transition-colors ${
                                language === 'vi'
                                    ? 'bg-[#0a0a0a] text-white'
                                    : 'text-gray-500 hover:bg-gray-100'
                            }`}
                        >VI</button>
                    </div>

                    {currentDriverId && (
                        <div className="flex items-center justify-center w-9 h-9 bg-gray-50 rounded-full border border-gray-200">
                            <NotificationBell userId={currentDriverId} variant="light" />
                        </div>
                    )}

                    <div ref={logoutRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setConfirmLogout(v => !v)}
                            className="flex items-center justify-center w-9 h-9 rounded-full text-red-600 bg-red-50 border border-red-100 hover:bg-red-100 active:bg-red-200 touch-manipulation transition-colors"
                            title={t('logout')}
                            aria-label={t('logout')}
                            aria-expanded={confirmLogout}
                            aria-haspopup="dialog"
                        >
                            <LogOut size={14} strokeWidth={2.25} />
                        </button>
                        {confirmLogout && (
                            <div
                                role="dialog"
                                aria-label={t('logout')}
                                className="absolute top-full right-0 mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-gray-100 p-3 min-w-[220px] animate-in fade-in slide-in-from-top-1 duration-150"
                            >
                                <p className="font-barlow text-[13px] font-semibold text-[#0a0a0a] mb-3">
                                    {t('logout')}?
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setConfirmLogout(false)}
                                        className="flex-1 min-h-[40px] px-3 py-2 font-barlow text-[13px] font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full touch-manipulation transition-colors"
                                    >
                                        {t('cancel')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onLogout}
                                        className="flex-1 min-h-[40px] px-3 py-2 font-barlow text-[13px] font-semibold text-white bg-[#0a0a0a] hover:bg-gray-900 active:bg-black rounded-full touch-manipulation transition-colors"
                                    >
                                        {t('logout')}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
});
