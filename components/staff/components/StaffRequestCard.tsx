import React from 'react';
import { ServiceRequest } from '../../../types';
import { Clock, MessageSquare } from 'lucide-react';
import { formatTime, getElapsedTime, isUrgent, getTypeStyle, parseOrderDetails } from '../services/staffUtils';
import { useSwipeGesture } from '../hooks/useSwipeGesture';

interface StaffRequestCardProps {
    req: ServiceRequest;
    viewMode: string;
    unreadCount: number;
    isFlashing: boolean;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading?: (id: string) => boolean;
    onChat: (room: string, type: string) => void;
    onClick?: () => void;
}

const STATUS_BAR: Record<string, string> = {
    PENDING: 'bg-amber-400',
    CONFIRMED: 'bg-blue-500',
    COMPLETED: 'bg-emerald-500',
};

const MAX_VISIBLE_ITEMS = 2;

export const StaffRequestCard: React.FC<StaffRequestCardProps> = ({ req, viewMode, unreadCount, isFlashing, onAction, isActionLoading, onChat, onClick }) => {
    const { orderItems, orderNote } = parseOrderDetails(req);
    const isUrg = isUrgent(req.timestamp) && viewMode === 'ACTIVE';
    const hiddenCount = Math.max(0, orderItems.length - MAX_VISIBLE_ITEMS);

    const swipeHandlers = useSwipeGesture({
        onSwipeRight: () => {
            if (isActionLoading?.(req.id)) return;
            if (req.status === 'PENDING') onAction(req.id, 'CONFIRMED');
            else if (req.status === 'CONFIRMED') onAction(req.id, 'COMPLETED');
        },
        onSwipeLeft: () => {
            if (req.status === 'PENDING' || req.status === 'CONFIRMED') {
                onChat(req.roomNumber, req.type);
            }
        },
    });

    return (
        <div
            onClick={onClick}
            {...swipeHandlers}
            className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden ${isFlashing ? 'ring-4 ring-red-500/20' : ''} ${isUrg ? 'border-l-4 border-l-red-500' : ''}`}
        >
            {/* Status color bar */}
            <div className={`h-1.5 ${STATUS_BAR[req.status] || 'bg-gray-300'}`} />

            <div className="p-3 flex flex-col gap-2.5">
                {/* Room + Wait Time row */}
                <div className="flex items-start justify-between">
                    <div>
                        <span className="text-[28px] font-black text-gray-900 leading-none font-serif">{req.roomNumber}</span>
                        <span className={`ml-2 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border tracking-widest ${getTypeStyle(req.type)}`}>{req.type}</span>
                    </div>
                    <div className={`px-2.5 py-1 rounded-xl text-right ${isUrg ? 'bg-red-50' : 'bg-gray-50'}`}>
                        <div className="text-[9px] font-black text-gray-400 uppercase">Wait</div>
                        <div className={`text-sm font-black ${isUrg ? 'text-red-600' : 'text-gray-900'}`}>{getElapsedTime(req.timestamp)}</div>
                    </div>
                </div>

                {/* Items preview */}
                <div className="min-h-[32px]">
                    {orderItems.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {orderItems.slice(0, MAX_VISIBLE_ITEMS).map((item, i) => (
                                <span key={i} className="bg-gray-50 text-gray-700 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-gray-100">{item.name}</span>
                            ))}
                            {hiddenCount > 0 && <span className="text-xs font-bold text-gray-400 self-center">+{hiddenCount} more</span>}
                        </div>
                    ) : (
                        <p className="text-sm italic text-gray-300">No items specified</p>
                    )}
                </div>

                {/* Time footer */}
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400">
                    <Clock size={12} /> {formatTime(req.timestamp)}
                    {viewMode === 'HISTORY' && req.completedAt && <span className="ml-auto text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg font-black">Done {formatTime(req.completedAt)}</span>}
                </div>

                {/* Action buttons */}
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    {req.status === 'PENDING' && (
                        <button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading?.(req.id)} className="flex-1 bg-gradient-to-r from-orange-600 to-orange-500 text-white py-3 rounded-xl text-sm font-black font-['Barlow'] shadow-[0_4px_12px_rgba(234,88,12,0.2)] hover:from-orange-700 hover:to-orange-600 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]">
                            Confirm
                        </button>
                    )}
                    {req.status === 'CONFIRMED' && (
                        <button onClick={() => onAction(req.id, 'COMPLETED')} disabled={isActionLoading?.(req.id)} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl text-sm font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]">
                            Complete
                        </button>
                    )}
                    {(req.status === 'PENDING' || req.status === 'CONFIRMED') && (
                        <button onClick={() => onChat(req.roomNumber, req.type)} className={`flex-1 py-3 rounded-xl text-sm font-black font-['Barlow'] border-[1.5px] flex items-center justify-center gap-2 active:scale-95 transition-all min-h-[48px] ${unreadCount > 0 ? 'bg-red-50 border-red-500 text-red-600 shadow-lg shadow-red-100' : 'bg-white border-gray-200 text-gray-700 hover:border-orange-400 hover:text-orange-600'}`}>
                            <MessageSquare size={18} strokeWidth={2.5} /> {unreadCount > 0 ? `Msg (${unreadCount})` : 'Chat'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
