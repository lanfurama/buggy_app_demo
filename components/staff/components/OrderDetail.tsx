import React, { useState } from 'react';
import { ServiceRequest } from '../../../types';
import { CheckCircle, PackageCheck, MessageCircle, X } from 'lucide-react';
import { OrderInfo } from './OrderInfo';
import { OrderItemsList } from './OrderItemsList';
import { formatTime } from '../services/staffUtils';
import ServiceChat from '../../ServiceChat';

interface OrderDetailProps {
    req: ServiceRequest;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading: boolean;
    layout: 'mobile' | 'tablet';
}

export const OrderDetail: React.FC<OrderDetailProps> = ({ req, onAction, isActionLoading, layout }) => {
    const [chatOpen, setChatOpen] = useState(false);

    return (
        <div className="flex flex-col h-full relative">
            {/* Header - only on tablet (mobile has its own top bar) */}
            {layout === 'tablet' && <OrderInfo req={req} />}

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                <OrderItemsList req={req} />

                {/* Metadata */}
                <div className="flex items-center gap-4 px-1 text-xs text-gray-400 font-['Barlow']">
                    <span>{req.timestamp ? new Date(req.timestamp).toLocaleDateString() : '-'}</span>
                    <span>{formatTime(req.timestamp)}</span>
                </div>
            </div>

            {/* Chat slide-up overlay */}
            {chatOpen && (
                <div className="absolute inset-0 top-14 bottom-[68px] z-20 bg-white flex flex-col">
                    <div className="px-4 py-2.5 flex items-center justify-between border-b border-gray-100 shrink-0">
                        <span className="text-sm font-semibold text-gray-700 font-['Barlow']">
                            Chat — Room {req.roomNumber}
                        </span>
                        <button
                            onClick={() => setChatOpen(false)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <div className="flex-1 min-h-0">
                        <ServiceChat
                            serviceType={req.type}
                            roomNumber={req.roomNumber}
                            label={`Guest Room ${req.roomNumber}`}
                            autoOpen={true}
                            userRole="staff"
                            hideFloatingButton={true}
                            isOpen={true}
                            inline={true}
                        />
                    </div>
                </div>
            )}

            {/* Bottom action bar */}
            <div className="p-3 bg-white border-t border-gray-100 flex gap-3 shrink-0 shadow-[0_-2px_8px_rgba(0,0,0,0.03)]">
                <button
                    onClick={() => setChatOpen(!chatOpen)}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold font-['Barlow'] transition-all active:scale-95 ${
                        chatOpen
                            ? 'bg-orange-50 text-orange-600 border border-orange-200'
                            : 'bg-white text-gray-600 border border-gray-200 hover:border-orange-300 hover:text-orange-600'
                    }`}
                >
                    <MessageCircle size={16} />
                    Chat
                </button>

                {req.status === 'PENDING' && (
                    <button
                        onClick={() => onAction(req.id, 'CONFIRMED')}
                        disabled={isActionLoading}
                        className="flex-1 bg-gradient-to-r from-orange-600 to-orange-500 text-white py-3 rounded-xl text-sm font-black font-['Barlow'] shadow-[0_4px_12px_rgba(234,88,12,0.2)] hover:from-orange-700 hover:to-orange-600 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                    >
                        <CheckCircle size={16} /> Confirm
                    </button>
                )}
                {req.status === 'CONFIRMED' && (
                    <button
                        onClick={() => onAction(req.id, 'COMPLETED')}
                        disabled={isActionLoading}
                        className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white py-3 rounded-xl text-sm font-black font-['Barlow'] shadow-[0_4px_12px_rgba(5,150,105,0.2)] hover:from-emerald-700 hover:to-emerald-600 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                    >
                        <PackageCheck size={16} /> Complete
                    </button>
                )}
            </div>
        </div>
    );
};
