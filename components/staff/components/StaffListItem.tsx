import React from 'react';
import { ServiceRequest } from '../../../types';
import { Clock } from 'lucide-react';
import { formatTime, getElapsedTime, isUrgent, getStatusStyle, getTypeStyle, parseOrderDetails } from '../services/staffUtils';

interface StaffListItemProps {
    req: ServiceRequest;
    viewMode: string;
    unreadCount: number;
    isFlashing: boolean;
    isSelected?: boolean;
    onClick?: () => void;
}

export const StaffListItem: React.FC<StaffListItemProps> = ({ req, viewMode, unreadCount, isFlashing, isSelected, onClick }) => {
    const { orderItems } = parseOrderDetails(req);
    const summary = orderItems.length > 0 ? orderItems.map(i => i.name).join(' · ') : (req.details || '—');
    const isUrg = isUrgent(req.timestamp) && viewMode === 'ACTIVE';

    return (
        <div
            onClick={onClick}
            className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors border-b border-gray-100 last:border-0 ${isSelected ? 'bg-orange-50 border-l-[3px] border-l-orange-500' : 'hover:bg-gray-50'} ${isFlashing ? 'bg-red-50' : ''} ${isUrg && !isSelected ? 'border-l-[3px] border-l-red-500' : ''}`}
        >
            <div className="flex flex-col items-center w-14 shrink-0">
                <span className="text-lg font-black text-gray-900 leading-none">{req.roomNumber}</span>
                <span className={`mt-1 text-[8px] font-black uppercase tracking-widest ${isUrg ? 'text-red-500' : 'text-gray-400'}`}>{getElapsedTime(req.timestamp)}</span>
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${getTypeStyle(req.type)}`}>{req.type}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getStatusStyle(req.status)}`}>{req.status}</span>
                    {unreadCount > 0 && <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
                </div>
                <p className="text-xs text-gray-600 truncate">{summary}</p>
            </div>

            <div className="shrink-0 text-[10px] text-gray-400">
                <Clock size={10} className="inline mr-1" />{formatTime(req.timestamp)}
            </div>
        </div>
    );
};
