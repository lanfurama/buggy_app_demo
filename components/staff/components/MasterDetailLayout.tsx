import React from 'react';
import { ServiceRequest } from '../../../types';
import { ViewMode, ServiceTypeFilter } from '../types';
import { StaffFilters } from './StaffFilters';
import { StaffListItem } from './StaffListItem';
import { OrderDetail } from './OrderDetail';
import { EmptyDetailState } from './EmptyDetailState';
import { ShieldCheck } from 'lucide-react';

interface MasterDetailLayoutProps {
    filteredRequests: ServiceRequest[];
    selectedRequest: ServiceRequest | null;
    onSelectRequest: (req: ServiceRequest) => void;
    viewMode: ViewMode;
    setViewMode: (v: ViewMode) => void;
    serviceTypeFilter: ServiceTypeFilter;
    setServiceTypeFilter: (s: ServiceTypeFilter) => void;
    activeCount: number;
    deptCounts: Record<string, number>;
    unreadCounts: Record<string, number>;
    flashingChats: Set<string>;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading: (id: string) => boolean;
    onChat: (room: string, type: string) => void;
    pendingCount: number;
    confirmedCount: number;
}

export const MasterDetailLayout: React.FC<MasterDetailLayoutProps> = ({
    filteredRequests, selectedRequest, onSelectRequest,
    viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter,
    activeCount, deptCounts, unreadCounts, flashingChats,
    onAction, isActionLoading, onChat, pendingCount, confirmedCount
}) => {
    return (
        <div className="flex flex-1 min-h-0 overflow-hidden">
            {/* Left Panel: List */}
            <div className="w-[40%] max-w-[480px] border-r border-gray-100 bg-white flex flex-col h-full">
                <StaffFilters
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    serviceTypeFilter={serviceTypeFilter}
                    setServiceTypeFilter={setServiceTypeFilter}
                    activeCount={activeCount}
                    deptCounts={deptCounts}
                    showViewToggle={true}
                />
                <div className="flex-1 overflow-y-auto">
                    {filteredRequests.length === 0 ? (
                        <div className="py-16 text-center">
                            <ShieldCheck className="mx-auto text-gray-200 mb-4" size={48} />
                            <p className="text-sm font-bold text-gray-400">No requests found</p>
                        </div>
                    ) : (
                        filteredRequests.map(req => {
                            const chatKey = `${req.roomNumber}_${req.type}`;
                            return (
                                <StaffListItem
                                    key={req.id}
                                    req={req}
                                    viewMode={viewMode}
                                    unreadCount={unreadCounts[chatKey] || 0}
                                    isFlashing={flashingChats.has(chatKey)}
                                    isSelected={selectedRequest?.id === req.id}
                                    onClick={() => onSelectRequest(req)}
                                />
                            );
                        })
                    )}
                </div>
            </div>

            {/* Right Panel: Detail */}
            <div className="flex-1 bg-gray-50 flex flex-col h-full">
                {selectedRequest ? (
                    <OrderDetail
                        req={selectedRequest}
                        onAction={onAction}
                        isActionLoading={isActionLoading(selectedRequest.id)}
                        layout="tablet"
                    />
                ) : (
                    <EmptyDetailState
                        pendingCount={pendingCount}
                        confirmedCount={confirmedCount}
                        deptCounts={deptCounts}
                    />
                )}
            </div>
        </div>
    );
};
