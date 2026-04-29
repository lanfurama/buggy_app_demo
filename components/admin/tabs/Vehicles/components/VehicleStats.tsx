import React from 'react';
import { CheckCircle, Car, Wrench, XCircle } from 'lucide-react';

interface VehicleStatsProps {
    counts: Record<string, number>;
}

export const VehicleStats: React.FC<VehicleStatsProps> = ({ counts }) => {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <div className="bg-white border border-gray-100 rounded-lg px-2.5 py-1.5 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">Available</span>
                    </div>
                    <div className="text-base font-black text-gray-900 leading-none">{counts.AVAILABLE || 0}</div>
                </div>
            </div>
            <div className="bg-white border border-gray-100 rounded-lg px-2.5 py-1.5 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <Car className="w-3.5 h-3.5 text-blue-500" />
                        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">In Use</span>
                    </div>
                    <div className="text-base font-black text-gray-900 leading-none">{counts.IN_USE || 0}</div>
                </div>
            </div>
            <div className="bg-white border border-gray-100 rounded-lg px-2.5 py-1.5 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <Wrench className="w-3.5 h-3.5 text-yellow-500" />
                        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">Maintenance</span>
                    </div>
                    <div className="text-base font-black text-gray-900 leading-none">{counts.MAINTENANCE || 0}</div>
                </div>
            </div>
            <div className="bg-white border border-gray-100 rounded-lg px-2.5 py-1.5 shadow-sm">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <XCircle className="w-3.5 h-3.5 text-red-500" />
                        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tight truncate">O.O.S</span>
                    </div>
                    <div className="text-base font-black text-gray-900 leading-none">{counts.OUT_OF_SERVICE || 0}</div>
                </div>
            </div>
        </div>
    );
};
