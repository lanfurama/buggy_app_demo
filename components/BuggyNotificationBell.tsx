// Bell icon + dropdown UI for admin/reception buggy activity feed; logic delegated to useBuggyNotifications
import React, { useState, useRef } from 'react';
import { Bell, X, Car, Clock, CheckCircle } from 'lucide-react';
import { RideRequest, BuggyStatus, User } from '../types';
import { useBuggyNotifications } from '../hooks/useBuggyNotifications';
import { useTranslation } from '../contexts/LanguageContext';
import { displayDestination } from '../utils/destinationDisplay';

interface BuggyNotificationBellProps {
    rides: RideRequest[];
    users: User[];
    onNavigate?: () => void;
    soundEnabled: boolean;
    onSoundToggle: (enabled: boolean) => void;
    localStorageKey?: string;
    showCompleted?: boolean;
    showAssigned?: boolean;
    showActive?: boolean;
}

const BuggyNotificationBell: React.FC<BuggyNotificationBellProps> = ({
    rides, users, onNavigate, soundEnabled, onSoundToggle,
    showCompleted = false, showAssigned = false, showActive = false,
}) => {
    const { t } = useTranslation();
    const [showDropdown, setShowDropdown] = useState(false);
    const notificationBellRef = useRef<HTMLDivElement>(null);

    const { notification, getAllActivities, getPendingCount } = useBuggyNotifications({
        rides, users, soundEnabled, showCompleted, showAssigned, showActive,
    });

    const getBadge = (activityType: string, r: RideRequest) => {
        switch (activityType) {
            case 'PENDING': return { label: 'NEW REQUEST', cls: 'bg-gray-100 border-gray-200 text-gray-700' };
            case 'ASSIGNED': return { label: 'DRIVER ACCEPTED', cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' };
            case 'ACTIVE': return { label: r.status === BuggyStatus.ARRIVING ? 'ARRIVING' : 'ON TRIP', cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' };
            case 'COMPLETED': return { label: 'COMPLETED', cls: 'bg-gray-100 border-gray-200 text-gray-600' };
            default: return { label: 'BUGGY', cls: 'bg-gray-100 border-gray-200 text-gray-700' };
        }
    };

    const formatDateTime = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffDays = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86400000);
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return diffDays === 0 ? timeStr : `${date.toLocaleDateString([], { day: '2-digit', month: '2-digit' })} ${timeStr}`;
    };

    const allActivities = getAllActivities();
    const totalCount = allActivities.length;

    return (
        <>
            {notification && (
                <div className={`fixed top-20 left-1/2 transform -translate-x-1/2 z-50 ${notification.type === 'success' ? 'bg-emerald-600' : notification.type === 'info' ? 'bg-slate-600' : 'bg-amber-500'} text-white px-4 py-3 rounded-lg shadow flex items-center gap-2 max-w-[min(24rem,calc(100vw-1rem))]`}>
                    <CheckCircle size={20} />
                    <span className="font-semibold text-sm">{notification.message}</span>
                </div>
            )}
            <div className="relative z-[100]" ref={notificationBellRef}>
                <button onClick={() => setShowDropdown(!showDropdown)} className="relative p-2 min-h-[44px] min-w-[44px] rounded-lg bg-slate-700 text-white hover:bg-slate-600 touch-manipulation flex items-center justify-center" title="View notifications">
                    <Bell size={18} />
                    {totalCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-slate-800">
                            {totalCount > 9 ? '9+' : totalCount}
                        </span>
                    )}
                </button>
                {showDropdown && (
                    <>
                        <div className="fixed inset-0 z-[100]" onClick={() => setShowDropdown(false)} />
                        <div className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-1rem))] bg-white rounded-xl shadow border border-gray-200 overflow-hidden z-[101]">
                            <div className="p-2.5 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
                                <h3 className="font-bold text-gray-800 text-base">Notifications</h3>
                                <div className="flex items-center gap-2">
                                    <button onClick={(e) => { e.stopPropagation(); onSoundToggle(!soundEnabled); }} className={`p-2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center touch-manipulation ${soundEnabled ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-gray-200 text-gray-500 hover:bg-gray-300'}`} title={soundEnabled ? 'Sound on' : 'Sound off'}>
                                        <Bell size={16} className={soundEnabled ? '' : 'opacity-50'} />
                                    </button>
                                    <button onClick={() => setShowDropdown(false)} className="p-2 min-h-[36px] min-w-[36px] rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-200 flex items-center justify-center touch-manipulation">
                                        <X size={18} strokeWidth={2.5} />
                                    </button>
                                </div>
                            </div>
                            <div className="max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                                {allActivities.length === 0 ? (
                                    <div className="p-12 text-center">
                                        <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                        <p className="text-gray-400 text-sm font-medium">No buggy activities</p>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-gray-100">
                                        {allActivities.map(({ ride, activityType }) => {
                                            const driver = users.find(u => u.id === ride.driverId);
                                            const badge = getBadge(activityType, ride);
                                            const timestamp = activityType === 'COMPLETED' && ride.completedAt ? ride.completedAt : ride.timestamp;
                                            return (
                                                <div key={ride.id} className="p-4 hover:bg-gray-50 cursor-pointer" onClick={() => { setShowDropdown(false); if (onNavigate) onNavigate(); }}>
                                                    <div className="flex justify-between items-start mb-2">
                                                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${badge.cls}`}>{badge.label}</span>
                                                        <span className="text-[10px] text-gray-500 font-medium">{formatDateTime(timestamp)}</span>
                                                    </div>
                                                    <h4 className="text-sm font-bold mb-1 text-gray-900">{ride.guestName || (ride.roomNumber ? `Guest ${ride.roomNumber}` : 'Walk-in')}</h4>
                                                    <p className="text-xs text-gray-500 leading-relaxed">{ride.pickup} → {displayDestination(ride.destination, t)}</p>
                                                    {ride.roomNumber && <p className="text-[10px] text-gray-400 mt-0.5">Room {ride.roomNumber}</p>}
                                                    {activityType === 'PENDING' && <p className="text-[10px] text-gray-600 mt-1 font-semibold">Waiting: {Math.floor((Date.now() - ride.timestamp) / 60000)} min</p>}
                                                    {(activityType === 'ASSIGNED' || activityType === 'ACTIVE') && <p className="text-[10px] text-emerald-700 mt-1 font-semibold">Driver: {driver?.lastName || 'Unknown'}</p>}
                                                    {activityType === 'COMPLETED' && <p className="text-[10px] text-gray-600 mt-1 font-semibold">Completed {Math.floor((Date.now() - (ride.completedAt || 0)) / 60000)} min ago</p>}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </>
    );
};

export default BuggyNotificationBell;
