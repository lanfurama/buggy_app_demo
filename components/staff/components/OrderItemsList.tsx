import React from 'react';
import { ServiceRequest } from '../../../types';
import { ShoppingBag, FileText } from 'lucide-react';
import { parseOrderDetails } from '../services/staffUtils';

export const OrderItemsList: React.FC<{ req: ServiceRequest }> = ({ req }) => {
    const { orderItems, orderNote } = parseOrderDetails(req);

    return (
        <div className="space-y-3">
            {/* Items */}
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2 font-['Barlow']">
                        <ShoppingBag size={14} className="text-orange-500" /> Items
                    </h3>
                    <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full font-['Barlow']">
                        {orderItems.length}
                    </span>
                </div>
                <div className="px-4 pb-3 space-y-2">
                    {orderItems.length > 0 ? orderItems.map((item, i) => (
                        <div key={i} className="flex items-center justify-between bg-gray-50/80 rounded-lg px-3.5 py-2.5 group hover:bg-orange-50/50 transition-colors">
                            <div className="flex items-center gap-2.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
                                <span className="text-sm font-medium text-gray-800 font-['Barlow']">{item.name}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-gray-400 font-['Barlow']">×{(item as any).quantity ?? 1}</span>
                        </div>
                    )) : (
                        <div className="py-4 text-center text-sm text-gray-400 font-['Barlow']">No items listed</div>
                    )}
                </div>
            </div>

            {/* Note */}
            {orderNote && (
                <div className="bg-orange-50/50 rounded-xl border border-orange-100 p-3.5 flex gap-3">
                    <FileText size={16} className="text-orange-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="text-[10px] font-semibold text-orange-500 uppercase tracking-wider font-['Barlow'] mb-1">Note</p>
                        <p className="text-sm text-orange-900 font-['Barlow'] leading-relaxed">{orderNote}</p>
                    </div>
                </div>
            )}
        </div>
    );
};
