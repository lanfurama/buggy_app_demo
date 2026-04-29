import React from 'react';
import { Inbox, Clock, CheckCircle } from 'lucide-react';

interface EmptyDetailStateProps {
    pendingCount: number;
    confirmedCount: number;
    deptCounts: Record<string, number>;
}

export const EmptyDetailState: React.FC<EmptyDetailStateProps> = ({ pendingCount, confirmedCount, deptCounts }) => {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Inbox className="text-gray-200 mb-6" size={64} strokeWidth={1.5} />
            <h3 className="text-lg font-bold text-gray-400 mb-2">Select a request to view details</h3>
            <p className="text-sm text-gray-300 mb-8">Choose an order from the list on the left</p>

            <div className="flex gap-4 mb-6">
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-center">
                    <Clock size={20} className="text-amber-500 mx-auto mb-1" />
                    <div className="text-2xl font-black text-amber-700">{pendingCount}</div>
                    <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Pending</div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-3 text-center">
                    <CheckCircle size={20} className="text-blue-500 mx-auto mb-1" />
                    <div className="text-2xl font-black text-blue-700">{confirmedCount}</div>
                    <div className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Confirmed</div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
                {Object.entries(deptCounts).filter(([k, v]) => k !== 'ALL' && (v as number) > 0).map(([dept, count]) => (
                    <span key={dept} className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-bold">
                        {dept} <span className="text-gray-400 ml-1">{count}</span>
                    </span>
                ))}
            </div>
        </div>
    );
};
