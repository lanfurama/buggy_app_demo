import React, { useMemo, useState, useCallback } from 'react';
import { UserRole, ServiceRequest } from '../../types';
import ServiceChat from '../ServiceChat';
import ConciergeChat from '../ConciergeChat';
import { StaffPortalProps } from './types';
import { useStaffToasts } from './hooks/useStaffToasts';
import { useStaffFilters } from './hooks/useStaffFilters';
import { useStaffRequests } from './hooks/useStaffRequests';
import { useStaffChat } from './hooks/useStaffChat';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';
import { staffService } from './services/staffService';
import { StaffHeader } from './components/StaffHeader';
import { StaffFilters } from './components/StaffFilters';
import { StaffRequestCard } from './components/StaffRequestCard';
import { StaffToast } from './components/StaffToast';
import { BottomTabBar } from './components/BottomTabBar';
import { MasterDetailLayout } from './components/MasterDetailLayout';
import { MobileDetailView } from './components/MobileDetailView';
import { ShieldCheck } from 'lucide-react';

export const StaffPortal: React.FC<StaffPortalProps> = ({ onLogout, user }) => {
    const { toasts, showToast, removeToast } = useStaffToasts();
    const { viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter, activeTab, handleTabChange, newOrderAlert, setNewOrderAlert, handleNewOrderClick } = useStaffFilters();
    const { requests, handleAction, isActionLoading } = useStaffRequests(user, showToast, setNewOrderAlert);
    const { activeChatRequest, setActiveChatRequest, unreadCounts, flashingChats } = useStaffChat(requests);
    const { isMobile } = useResponsiveLayout();
    const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
    const selectedOrder = useMemo(
        () => requests.find(r => r.id === selectedOrderId) ?? null,
        [requests, selectedOrderId]
    );
    const selectOrder = useCallback((req: ServiceRequest) => setSelectedOrderId(req.id), []);
    const clearOrder = useCallback(() => setSelectedOrderId(null), []);

    const handleLogout = async () => {
        if (user.id && (user.role === UserRole.STAFF || user.role === UserRole.SUPERVISOR)) {
            try { await staffService.setOffline(user.id); } catch (e) { console.error(e); }
        }
        onLogout();
    };

    const filteredRequests = useMemo(() => {
        return requests.filter(req => {
            if (req.type === 'BUGGY') return false;
            if (user.role !== UserRole.SUPERVISOR && user.department && user.department !== 'All' && req.type !== user.department.toUpperCase()) return false;
            if (serviceTypeFilter !== 'ALL' && req.type !== serviceTypeFilter) return false;
            return viewMode === 'ACTIVE' ? (req.status === 'PENDING' || req.status === 'CONFIRMED') : req.status === 'COMPLETED';
        }).sort((a, b) => {
            if (viewMode !== 'ACTIVE') return b.timestamp - a.timestamp;
            if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
            if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;
            return b.timestamp - a.timestamp;
        });
    }, [requests, user, serviceTypeFilter, viewMode]);

    const { activeCount, pendingCount, confirmedCount, deptCounts } = useMemo(() => {
        let active = 0, pending = 0, confirmed = 0;
        const depts: Record<string, number> = { ALL: 0, DINING: 0, SPA: 0, POOL: 0, BUTLER: 0, HOUSEKEEPING: 0 };
        requests.forEach(r => {
            if (r.type === 'BUGGY') return;
            const isActive = r.status === 'PENDING' || r.status === 'CONFIRMED';
            const isHistory = r.status === 'COMPLETED';
            if (isActive) active++;
            if (r.status === 'PENDING') pending++;
            if (r.status === 'CONFIRMED') confirmed++;
            const matchStatus = viewMode === 'ACTIVE' ? isActive : isHistory;
            if (matchStatus) {
                depts.ALL++;
                if (depts[r.type] !== undefined) depts[r.type]++;
            }
        });
        return { activeCount: active, pendingCount: pending, confirmedCount: confirmed, deptCounts: depts };
    }, [requests, viewMode]);

    const handleChat = (room: string, type: string) => setActiveChatRequest({ roomNumber: room, type });

    // ========================
    // TABLET LAYOUT
    // ========================
    if (!isMobile) {
        return (
            <div className="h-screen flex flex-col bg-[#fafafa]">
                <StaffToast toasts={toasts} onRemove={removeToast} />
                <StaffHeader user={user} onLogout={handleLogout} newOrderAlert={newOrderAlert} onNewOrderClick={handleNewOrderClick} isMobile={false} />
                <MasterDetailLayout
                    filteredRequests={filteredRequests}
                    selectedRequest={selectedOrder}
                    onSelectRequest={selectOrder}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    serviceTypeFilter={serviceTypeFilter}
                    setServiceTypeFilter={setServiceTypeFilter}
                    activeCount={activeCount}
                    deptCounts={deptCounts}
                    unreadCounts={unreadCounts}
                    flashingChats={flashingChats}
                    onAction={handleAction}
                    isActionLoading={isActionLoading}
                    onChat={handleChat}
                    pendingCount={pendingCount}
                    confirmedCount={confirmedCount}
                />
            </div>
        );
    }

    // ========================
    // MOBILE LAYOUT
    // ========================
    return (
        <div className="min-h-screen bg-[#fafafa] flex flex-col pb-14">
            <StaffToast toasts={toasts} onRemove={removeToast} />
            <StaffHeader user={user} onLogout={handleLogout} newOrderAlert={newOrderAlert} onNewOrderClick={handleNewOrderClick} isMobile={true} />

            {/* Orders / History tab content */}
            {(activeTab === 'orders' || activeTab === 'history') && (
                <>
                    <StaffFilters
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        serviceTypeFilter={serviceTypeFilter}
                        setServiceTypeFilter={setServiceTypeFilter}
                        activeCount={activeCount}
                        deptCounts={deptCounts}
                        showViewToggle={false}
                    />
                    <div className="p-2 flex-1 space-y-2">
                        {filteredRequests.length === 0 ? (
                            <div className="py-24 text-center">
                                <ShieldCheck className="mx-auto text-gray-200 mb-6" size={64} />
                                <h3 className="font-bold text-gray-400 text-lg uppercase tracking-widest">No requests found</h3>
                            </div>
                        ) : (
                            filteredRequests.map(req => {
                                const chatKey = `${req.roomNumber}_${req.type}`;
                                return (
                                    <StaffRequestCard
                                        key={req.id}
                                        req={req}
                                        viewMode={viewMode}
                                        unreadCount={unreadCounts[chatKey] || 0}
                                        isFlashing={flashingChats.has(chatKey)}
                                        onAction={handleAction}
                                        isActionLoading={isActionLoading}
                                        onChat={handleChat}
                                        onClick={() => selectOrder(req)}
                                    />
                                );
                            })
                        )}
                    </div>
                </>
            )}

            {/* AI Chat tab content */}
            {activeTab === 'ai-chat' && (
                <div className="flex-1 flex flex-col">
                    <ConciergeChat onClose={() => handleTabChange('orders')} mode="staff" />
                </div>
            )}

            {/* Mobile Detail View (slide-in) */}
            {selectedOrder && (
                <MobileDetailView
                    req={selectedOrder}
                    onBack={clearOrder}
                    onAction={handleAction}
                    isActionLoading={isActionLoading}
                />
            )}

            {/* Service Chat overlay (from card chat button) */}
            {activeChatRequest && !selectedOrder && (
                <ServiceChat serviceType={activeChatRequest.type} roomNumber={activeChatRequest.roomNumber} label={`Room ${activeChatRequest.roomNumber}`} autoOpen={true} userRole="staff" onClose={() => setActiveChatRequest(null)} />
            )}

            <BottomTabBar activeTab={activeTab} onTabChange={handleTabChange} pendingCount={pendingCount} />
        </div>
    );
};
