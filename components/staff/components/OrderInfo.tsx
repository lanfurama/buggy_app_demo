import React from 'react';
import { ServiceRequest } from '../../../types';
import { getTypeStyle } from '../services/staffUtils';

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
    PENDING: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Pending' },
    CONFIRMED: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Confirmed' },
    COMPLETED: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Completed' },
};

export const OrderInfo: React.FC<{ req: ServiceRequest }> = ({ req }) => {
    const status = STATUS_CONFIG[req.status] || STATUS_CONFIG.PENDING;

    return (
        <div className="h-14 px-4 flex items-center justify-between bg-white border-b border-gray-100 shrink-0">
            <div className="flex items-center gap-3">
                <span className="font-serif text-xl font-semibold text-gray-900">Room {req.roomNumber}</span>
            </div>
            <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-['Barlow'] ${status.bg} ${status.text}`}>
                    {status.label}
                </span>
                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider font-['Barlow'] ${getTypeStyle(req.type)}`}>
                    {req.type}
                </span>
            </div>
        </div>
    );
};
