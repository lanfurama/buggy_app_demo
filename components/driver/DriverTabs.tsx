import React from 'react';
import { ListTodo, History, Truck, MessageSquare } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import type { DriverVehicleAssignment } from './VehicleSelector';

interface DriverTabsProps {
    viewMode: 'REQUESTS' | 'HISTORY';
    onViewModeChange: (mode: 'REQUESTS' | 'HISTORY') => void;
    requestsCount: number;
    historyCount: number;
    vehicleAssignment?: DriverVehicleAssignment | null;
    onOpenVehicleSwitch?: () => void;
    chatAvailable?: boolean;
    chatOpen?: boolean;
    onOpenChat?: () => void;
    chatUnreadCount?: number;
}

export const DriverTabs: React.FC<DriverTabsProps> = React.memo(({
    viewMode,
    onViewModeChange,
    requestsCount,
    vehicleAssignment,
    onOpenVehicleSwitch,
    chatAvailable = false,
    chatOpen = false,
    onOpenChat,
    chatUnreadCount = 0,
}) => {
    const { t } = useTranslation();
    const vehicleLabel = vehicleAssignment?.vehicle_number?.trim() || t('driver_vehicle_select');
    const chatActive = chatOpen && chatAvailable;
    const requestsTabActive = viewMode === 'REQUESTS' && !chatOpen;
    const historyTabActive = viewMode === 'HISTORY' && !chatOpen;

    return (
        <div
            className="fixed bottom-0 left-0 right-0 z-[45] px-3 pb-3 pointer-events-none sm:px-4"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
            {/* Floating rounded-[20px] nav bar with white background + subtle shadow */}
            <div className="pointer-events-auto rounded-[20px] bg-white/95 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-black/5 flex items-stretch min-h-[60px] overflow-hidden">
                {/* Vehicle — dark accent block */}
                <button
                    type="button"
                    onClick={onOpenVehicleSwitch}
                    disabled={!onOpenVehicleSwitch}
                    className="flex-shrink-0 flex flex-col items-center justify-center gap-0.5 px-3 w-[5rem] touch-manipulation active:bg-gray-50 disabled:opacity-50 disabled:active:bg-transparent"
                    title={`${vehicleLabel} — ${t('driver_vehicle_switch')}`}
                    aria-label={t('driver_vehicle_switch')}
                >
                    <div className="w-7 h-7 rounded-full bg-[#0a0a0a] flex items-center justify-center">
                        <Truck size={14} className="text-white" strokeWidth={2.25} />
                    </div>
                    <span className="font-barlow font-bold text-[10px] text-[#0a0a0a] leading-none text-center max-w-full truncate w-full tracking-tight">
                        {vehicleLabel}
                    </span>
                </button>

                <div className="w-px bg-gray-100 my-3" />

                {/* Requests */}
                <button
                    type="button"
                    onClick={() => onViewModeChange('REQUESTS')}
                    className="flex-1 flex flex-col items-center justify-center touch-manipulation active:bg-gray-50 transition-colors relative min-w-0 px-1"
                >
                    {requestsTabActive && (
                        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[#0a0a0a] rounded-full" />
                    )}
                    <div className="relative mb-0.5">
                        <ListTodo
                            size={20}
                            strokeWidth={2.25}
                            className={requestsTabActive ? 'text-[#0a0a0a]' : 'text-gray-400'}
                        />
                        {requestsCount > 0 && (
                            <div className="absolute -top-1 -right-2 bg-emerald-600 text-white font-barlow text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center shadow-sm tabular-nums">
                                {requestsCount > 9 ? '9+' : requestsCount}
                            </div>
                        )}
                    </div>
                    <span className={`font-barlow text-[11px] font-semibold truncate max-w-full tracking-tight ${requestsTabActive ? 'text-[#0a0a0a]' : 'text-gray-400'}`}>
                        {t('driver_requests')}
                    </span>
                </button>

                <div className="w-px bg-gray-100 my-3" />

                {/* Chat */}
                <button
                    type="button"
                    onClick={() => chatAvailable && onOpenChat?.()}
                    disabled={!chatAvailable || !onOpenChat}
                    className={`flex-1 flex flex-col items-center justify-center touch-manipulation transition-colors duration-200 relative min-w-0 px-1 ${
                        chatAvailable ? 'active:bg-gray-50' : 'opacity-40 cursor-not-allowed'
                    }`}
                    aria-pressed={chatActive}
                    title={
                        chatAvailable
                            ? chatUnreadCount > 0
                                ? `${t('driver_chat')} (${chatUnreadCount})`
                                : t('driver_chat')
                            : t('driver_chat_no_ride')
                    }
                    aria-label={chatUnreadCount > 0 ? `${t('driver_chat')} (${chatUnreadCount})` : t('driver_chat')}
                    aria-disabled={!chatAvailable}
                >
                    {chatActive && (
                        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[#0a0a0a] rounded-full" />
                    )}
                    <div className="relative mb-0.5">
                        <div
                            className={
                                chatAvailable && !chatActive && chatUnreadCount > 0
                                    ? 'motion-safe:animate-pulse'
                                    : undefined
                            }
                        >
                            <MessageSquare
                                size={20}
                                strokeWidth={2.25}
                                className={
                                    !chatAvailable
                                        ? 'text-gray-400'
                                        : chatActive
                                          ? 'text-[#0a0a0a]'
                                          : chatUnreadCount > 0
                                            ? 'text-red-500'
                                            : 'text-gray-600'
                                }
                            />
                        </div>
                        {chatAvailable && chatUnreadCount > 0 && (
                            <div className="absolute -top-1 -right-2 bg-red-500 text-white font-barlow text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center shadow-sm border border-white tabular-nums">
                                {chatUnreadCount > 99 ? '99+' : chatUnreadCount}
                            </div>
                        )}
                    </div>
                    <span
                        className={`font-barlow text-[11px] font-semibold truncate max-w-full tracking-tight ${
                            !chatAvailable
                                ? 'text-gray-400'
                                : chatActive
                                  ? 'text-[#0a0a0a]'
                                  : chatUnreadCount > 0
                                    ? 'text-red-600'
                                    : 'text-gray-600'
                        }`}
                    >
                        {t('driver_chat')}
                    </span>
                </button>

                <div className="w-px bg-gray-100 my-3" />

                {/* History */}
                <button
                    type="button"
                    onClick={() => onViewModeChange('HISTORY')}
                    className="flex-1 flex flex-col items-center justify-center touch-manipulation active:bg-gray-50 transition-colors relative min-w-0 px-1"
                >
                    {historyTabActive && (
                        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-[#0a0a0a] rounded-full" />
                    )}
                    <div className="relative mb-0.5">
                        <History
                            size={20}
                            strokeWidth={2.25}
                            className={historyTabActive ? 'text-[#0a0a0a]' : 'text-gray-400'}
                        />
                    </div>
                    <span className={`font-barlow text-[11px] font-semibold truncate max-w-full tracking-tight ${historyTabActive ? 'text-[#0a0a0a]' : 'text-gray-400'}`}>
                        {t('driver_history')}
                    </span>
                </button>
            </div>
        </div>
    );
});
