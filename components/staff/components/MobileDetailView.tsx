import React, { useEffect, useState } from 'react';
import { ServiceRequest } from '../../../types';
import { ArrowLeft } from 'lucide-react';

import { OrderDetail } from './OrderDetail';

interface MobileDetailViewProps {
    req: ServiceRequest;
    onBack: () => void;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading: (id: string) => boolean;
}

export const MobileDetailView: React.FC<MobileDetailViewProps> = ({ req, onBack, onAction, isActionLoading }) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        // Trigger slide-in animation
        requestAnimationFrame(() => setVisible(true));
    }, []);

    const handleBack = () => {
        setVisible(false);
        setTimeout(onBack, 200); // Wait for slide-out animation
    };

    return (
        <div className={`fixed inset-0 z-50 bg-gray-50 flex flex-col transition-transform duration-200 ease-out ${visible ? 'translate-x-0' : 'translate-x-full'}`}>
            {/* Top bar */}
            <div className="flex items-center gap-3 px-3 py-2 bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400 h-12 shrink-0">
                <button onClick={handleBack} className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 active:scale-90 transition-all -ml-1 text-white">
                    <ArrowLeft size={22} />
                </button>
                <span className="text-lg font-black text-white font-serif">Room {req.roomNumber}</span>
                <span className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-white/20 text-white border border-white/30">{req.type}</span>
                <span className="px-2 py-0.5 rounded-lg text-[9px] font-bold bg-white/20 text-white border border-white/30">{req.status}</span>
            </div>

            {/* Detail content */}
            <div className="flex-1 min-h-0">
                <OrderDetail req={req} onAction={onAction} isActionLoading={isActionLoading(req.id)} layout="mobile" />
            </div>
        </div>
    );
};
