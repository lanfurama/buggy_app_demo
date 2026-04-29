import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Zap, History, ChevronDown } from 'lucide-react';
import { useTranslation } from '../contexts/LanguageContext';
import ServiceChat from './ServiceChat';
import { DriverHeader } from './driver/DriverHeader';
import { DriverTabs } from './driver/DriverTabs';
import { LoadingOverlay } from './driver/LoadingOverlay';
import { EmptyState } from './driver/EmptyState';
import { CurrentJobBanner } from './driver/CurrentJobBanner';
import { CurrentJobCard } from './driver/CurrentJobCard';
import { CurrentJobCardMerged } from './driver/CurrentJobCardMerged';
import { MergeSuggestionCard } from './driver/MergeSuggestionCard';
import { RideRequestCard } from './driver/RideRequestCard';
import { useDriverMerge } from './driver/hooks/useDriverMerge';
import { HistoryRideCard } from './driver/HistoryRideCard';
import { ScheduleSection } from './driver/ScheduleSection';
import { CreateRideModal } from './driver/CreateRideModal';
import { DriverProfileModal } from './driver/DriverProfileModal';
import { VehicleOnboarding } from './driver/VehicleOnboarding';
import { VehicleSwitchSheet } from './driver/VehicleSwitchSheet';
import { useDriverData } from './driver/hooks/useDriverData';
import GpsBlockedScreen from './GpsBlockedScreen';
import { useRides } from './driver/hooks/useRides';
import { useDriverSSE } from '../hooks/useDriverSSE';
import { useRideActions } from './driver/hooks/useRideActions';
import { useCreateRide } from './driver/hooks/useCreateRide';
import { useVehicleAssignment } from './driver/hooks/useVehicleAssignment';
import {
    getPendingRides,
    getHistoryRides,
    getCurrentRide,
    filterDriverHistoryRides,
    filterDriverHistoryBySearch,
    excludeMergedSatelliteHistoryRows,
    getMergeGroupMembersForHistory,
    isWalkInRoomNumber,
    type DriverHistoryFilter,
} from './driver/utils/rideFilters';
import { DriverHistoryToolbar } from './driver/DriverHistoryToolbar';
import { apiClient } from '../services/apiClient';
import { useToast } from '../hooks/useToast';

const DriverPortal: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const navigate = useNavigate();
    const [viewMode, setViewMode] = useState<'REQUESTS' | 'HISTORY'>('REQUESTS');
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showVehicleSwitchSheet, setShowVehicleSwitchSheet] = useState(false);
    const [historyLimit, setHistoryLimit] = useState(30);
    const [historyFilter, setHistoryFilter] = useState<DriverHistoryFilter>('all');
    const [historySearchQuery, setHistorySearchQuery] = useState('');
    const [chatRoomNumber, setChatRoomNumber] = useState<string | null>(null);
    const { t } = useTranslation();
    const toast = useToast();
    const [loggingOut, setLoggingOut] = useState(false);
    const { driverInfo, refreshDriverInfo, retryGps, locations, schedules, currentTime, currentDriverId, currentDriverActualId, driverCoords } = useDriverData();
    const { assignment: vehicleAssignment, loading: loadingAssignment, handleAssignmentChange } = useVehicleAssignment(currentDriverActualId?.toString() || null);

    useEffect(() => {
        if (currentDriverActualId === null) {
            navigate('/driver/login', { replace: true });
        }
    }, [currentDriverActualId, navigate]);
    const { rides, setRides, myRideId, setMyRideId, showChat, setShowChat, setHasUnreadChat, chatUnreadCount, setChatUnreadCount, loadRidesWithRetry } = useRides(currentDriverActualId, !!vehicleAssignment?.vehicle_id);
    useDriverSSE({
        driverId: currentDriverActualId,
        onRideEvent: loadRidesWithRetry,
        onChatEvent: loadRidesWithRetry,
        enabled: !!currentDriverActualId,
    });
    const { loadingAction, acceptRide, pickUpGuest, completeRide, pickUpMergedGuest, dropOffMergedGuest, updateDestination } = useRideActions(setRides, setMyRideId, setShowChat, vehicleAssignment);

    // Memoize filtered rides to prevent unnecessary recalculations
    const pendingRides = useMemo(() => getPendingRides(rides, currentTime), [rides, currentTime]);
    const historyRides = useMemo(() => {
        const raw = getHistoryRides(rides, currentDriverActualId);
        return excludeMergedSatelliteHistoryRows(raw);
    }, [rides, currentDriverActualId]);
    const myCurrentRide = useMemo(() => getCurrentRide(rides, myRideId), [rides, myRideId]);

    const historyFilterCounts = useMemo(() => {
        const merged = historyRides.filter(r => Boolean(r.isMerged)).length;
        const walkin = historyRides.filter(r => isWalkInRoomNumber(r.roomNumber) && !r.isMerged).length;
        const room = historyRides.filter(r => !isWalkInRoomNumber(r.roomNumber) && !r.isMerged).length;
        return {
            all: historyRides.length,
            walkin,
            room,
            merged,
        };
    }, [historyRides]);

    const historyAfterFilterOnly = useMemo(
        () => filterDriverHistoryRides(historyRides, historyFilter),
        [historyRides, historyFilter],
    );

    const filteredHistoryRides = useMemo(
        () => filterDriverHistoryBySearch(historyAfterFilterOnly, historySearchQuery, rides),
        [historyAfterFilterOnly, historySearchQuery, rides],
    );

    useEffect(() => {
        if (historyFilter === 'walkin' && historyFilterCounts.walkin === 0) setHistoryFilter('all');
        else if (historyFilter === 'room' && historyFilterCounts.room === 0) setHistoryFilter('all');
        else if (historyFilter === 'merged' && historyFilterCounts.merged === 0) setHistoryFilter('all');
    }, [historyFilter, historyFilterCounts]);

    const handleHistoryFilterChange = useCallback((f: DriverHistoryFilter) => {
        setHistoryFilter(f);
        setHistoryLimit(30);
    }, []);

    const handleHistorySearchChange = useCallback((value: string) => {
        setHistorySearchQuery(value);
        setHistoryLimit(30);
    }, []);

    // Reset chat room selection when current ride changes
    useEffect(() => {
        setChatRoomNumber(null);
    }, [myRideId]);

    const handleViewModeChange = useCallback(
        (mode: 'REQUESTS' | 'HISTORY') => {
            setViewMode(mode);
            setShowChat(false);
            setChatRoomNumber(null);
        },
        [setShowChat],
    );

    const { mergeSuggestion, acceptMerge, rejectMerge, isMerging } = useDriverMerge(pendingRides, locations, setRides, setMyRideId, currentDriverActualId, driverCoords, !!vehicleAssignment?.vehicle_id, vehicleAssignment?.capacity ?? 6, !!myCurrentRide);
    const { showCreateModal, setShowCreateModal, isCreatingRide, manualRideData, setManualRideData, handleCreateManualRide } = useCreateRide(setRides, setMyRideId, handleViewModeChange);

    // Memoize UI handlers to prevent child re-renders
    const handleOpenChat = useCallback(() => {
        setShowChat(true);
        setHasUnreadChat(false);
        setChatUnreadCount(0);
    }, [setShowChat, setHasUnreadChat, setChatUnreadCount]);

    const handleCloseChat = useCallback(() => {
        setShowChat(false);
    }, [setShowChat]);

    const handleOpenProfile = useCallback(() => setShowProfileModal(true), []);
    const handleCloseProfile = useCallback(() => setShowProfileModal(false), []);
    const handleOpenVehicleSwitch = useCallback(() => setShowVehicleSwitchSheet(true), []);
    const handleCloseVehicleSwitch = useCallback(() => setShowVehicleSwitchSheet(false), []);
    const handleOpenCreateModal = useCallback(() => setShowCreateModal(true), [setShowCreateModal]);
    const handleCloseCreateModal = useCallback(() => !isCreatingRide && setShowCreateModal(false), [setShowCreateModal, isCreatingRide]);
    const handleLoadMore = useCallback(() => setHistoryLimit(prev => prev + 30), []);

    const handleDriverLogout = useCallback(async () => {
        if (loggingOut) return;
        if (myCurrentRide) {
            toast.error(t('driver_logout_blocked_active_ride'));
            return;
        }
        if (vehicleAssignment?.vehicle_id && currentDriverActualId) {
            try {
                setLoggingOut(true);
                await apiClient.post('/drivers/unassign-vehicle', {
                    driver_id: currentDriverActualId,
                });
            } catch (err) {
                const msg = err instanceof Error && err.message?.trim() ? err.message.trim() : '';
                toast.error(msg || t('driver_logout_unassign_failed'));
                setLoggingOut(false);
                return;
            }
        }
        onLogout();
    }, [loggingOut, myCurrentRide, vehicleAssignment, currentDriverActualId, onLogout, toast, t]);

    const handleOpenVehicleSwitchWithCloseChat = useCallback(() => {
        setShowChat(false);
        handleOpenVehicleSwitch();
    }, [handleOpenVehicleSwitch, setShowChat]);

    if (!loadingAssignment && currentDriverActualId && vehicleAssignment === null) {
        return (
            <VehicleOnboarding
                driverId={currentDriverActualId}
                driverName={(driverInfo.name || '').replace(/^Mr\.\s*/i, '').trim() || driverInfo.name || ''}
                onAssignmentSuccess={handleAssignmentChange}
                onLogout={handleDriverLogout}
            />
        );
    }

    // GPS is denied or unavailable — block all app functionality
    const gpsBlocked = driverInfo.gpsStatus?.isDenied ||
        (driverInfo.gpsStatus?.isUnavailable && driverInfo.gpsStatus?.isStale);

    if (gpsBlocked) {
        return (
            <GpsBlockedScreen
                onRetry={retryGps}
                onExit={handleDriverLogout}
                exitLabel={t('gps_blocked_logout_exit')}
                exitIcon="logout"
                theme="driver"
            />
        );
    }

    return (
        <div className="min-h-screen min-h-[100dvh] bg-[#fefce8] text-gray-900 flex flex-col relative overflow-x-hidden" style={{ paddingBottom: 'calc(5.5rem + env(safe-area-inset-bottom, 0px))' }}>
            <LoadingOverlay loadingAction={loadingAction} />
            <DriverHeader
                driverInfo={driverInfo}
                schedules={schedules}
                currentDriverId={currentDriverId}
                onLogout={handleDriverLogout}
                onOpenProfile={handleOpenProfile}
            />
            
            {showVehicleSwitchSheet && currentDriverActualId && (
                <VehicleSwitchSheet
                    isOpen={showVehicleSwitchSheet}
                    onClose={handleCloseVehicleSwitch}
                    driverId={currentDriverActualId}
                    currentAssignment={vehicleAssignment}
                    onAssignmentChange={handleAssignmentChange}
                />
            )}
            
            {showProfileModal && currentDriverActualId && (
                <DriverProfileModal
                    driverId={currentDriverActualId}
                    currentLastName={(driverInfo.name || '').replace(/^Mr\.\s*/i, '').trim() || driverInfo.name || ''}
                    vehicleAssignment={vehicleAssignment}
                    onVehicleAssignmentChange={handleAssignmentChange}
                    onClose={handleCloseProfile}
                    onSuccess={refreshDriverInfo}
                />
            )}

            <div className="flex-1 overflow-y-auto overflow-x-hidden bg-[#fefce8] overscroll-behavior-y-contain scroll-smooth">
{/* CURRENT JOB Banner */}
                {myCurrentRide && viewMode === 'REQUESTS' && (
                    <CurrentJobBanner ride={myCurrentRide} currentTime={currentTime} />
                )}

                {/* REQUESTS VIEW */}
                {viewMode === 'REQUESTS' && (
                    <div className="flex flex-col min-h-full">
                        {myCurrentRide ? (
                            <div className="flex-1">
                                {myCurrentRide.isMerged ? (
                                    <CurrentJobCardMerged
                                        ride={myCurrentRide}
                                        allRides={rides}
                                        loadingAction={loadingAction}
                                        onPickUp={pickUpMergedGuest}
                                        onDropOff={dropOffMergedGuest}
                                        onUpdateDestination={updateDestination}
                                        locations={locations}
                                    />                                ) : (
                                    <CurrentJobCard
                                        ride={myCurrentRide}
                                        loadingAction={loadingAction}
                                        onPickUp={pickUpGuest}
                                        onComplete={completeRide}
                                        onUpdateDestination={updateDestination}
                                        vehicleAssignment={vehicleAssignment}
                                        locations={locations}
                                    />                                )}
                            </div>
                        ) : (
                            <div className="flex-1 pt-1" style={{ paddingBottom: 'max(8rem, calc(8rem + env(safe-area-inset-bottom, 0px)))' }}>
                                {mergeSuggestion && (
                                    <MergeSuggestionCard
                                        suggestion={mergeSuggestion}
                                        onAccept={acceptMerge}
                                        onReject={rejectMerge}
                                        isMerging={isMerging}
                                    />
                                )}
                                {pendingRides.length === 0 ? (
                                    <EmptyState
                                        icon={Zap}
                                        title={t('driver_waiting_requests')}
                                        description={t('driver_new_requests_desc')}
                                    />
                                ) : (
                                    pendingRides.map((ride) => (
                                        <RideRequestCard
                                            key={ride.id}
                                            ride={ride}
                                            currentTime={currentTime}
                                            loadingAction={loadingAction}
                                            onAccept={acceptRide}
                                        />
                                    ))
                                )}

                                <ScheduleSection schedules={schedules} />
                            </div>
                        )}
                    </div>
                )}

                {/* HISTORY VIEW */}
                {viewMode === 'HISTORY' && (
                    <div className="px-3 pt-2" style={{ paddingBottom: 'max(6rem, calc(6rem + env(safe-area-inset-bottom, 0px)))' }}>
                        {historyRides.length === 0 ? (
                            <EmptyState
                                icon={History}
                                title={t('driver_no_history')}
                                description={t('driver_history_desc')}
                                iconColor="text-gray-400"
                            />
                        ) : (
                            <>
                                <DriverHistoryToolbar
                                    filter={historyFilter}
                                    onFilterChange={handleHistoryFilterChange}
                                    counts={historyFilterCounts}
                                    matchCount={filteredHistoryRides.length}
                                    scopeAfterFilterCount={historyAfterFilterOnly.length}
                                    totalHistoryCount={historyRides.length}
                                    searchQuery={historySearchQuery}
                                    onSearchChange={handleHistorySearchChange}
                                />
                                {filteredHistoryRides.length === 0 ? (
                                    <EmptyState
                                        icon={History}
                                        title={
                                            historySearchQuery.trim()
                                                ? t('driver_history_search_no_results')
                                                : t('driver_history_no_match')
                                        }
                                        description={
                                            historySearchQuery.trim()
                                                ? t('driver_history_search_clear_hint')
                                                : t('driver_history_try_other_filter')
                                        }
                                        iconColor="text-gray-400"
                                    />
                                ) : (
                                    <div className="flex flex-col gap-2.5">
                                        {filteredHistoryRides.slice(0, historyLimit).map(ride => (
                                            <HistoryRideCard
                                                key={ride.id}
                                                ride={ride}
                                                vehicleAssignment={vehicleAssignment}
                                                mergeGroupRides={
                                                    ride.isMerged ? getMergeGroupMembersForHistory(rides, ride) : undefined
                                                }
                                            />
                                        ))}
                                        {filteredHistoryRides.length > historyLimit && (
                                            <button
                                                type="button"
                                                onClick={handleLoadMore}
                                                className="w-full py-3 font-barlow text-[12px] font-semibold text-gray-700 bg-white rounded-full border border-black/5 shadow-[0_4px_12px_rgba(0,0,0,0.04)] flex items-center justify-center gap-1.5 touch-manipulation active:scale-[0.98] min-h-[44px] tracking-tight"
                                            >
                                                <ChevronDown size={13} strokeWidth={2.25} />
                                                {t('driver_load_more')} ({filteredHistoryRides.length - historyLimit}{' '}
                                                {t('driver_remaining')})
                                            </button>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Create Manual Ride — premium pill FAB with circular plus icon */}
            {!myCurrentRide && viewMode === 'REQUESTS' && (
                <button
                    type="button"
                    onClick={handleOpenCreateModal}
                    className="fixed right-4 md:right-6 flex items-center gap-2 rounded-full bg-[#0a0a0a] pl-5 pr-1.5 py-1.5 text-white z-40 shadow-[0_12px_32px_rgba(0,0,0,0.25)] touch-manipulation active:scale-[0.98] transition-transform"
                    style={{ bottom: 'max(6.5rem, calc(6.5rem + env(safe-area-inset-bottom, 0px)))' }}
                    title={t('driver_create_new_ride')}
                    aria-label={t('driver_create_new_ride')}
                >
                    <span className="font-barlow font-semibold text-[14px] leading-tight tracking-tight whitespace-nowrap">
                        {t('driver_create_ride_fab')}
                    </span>
                    <span className="w-10 h-10 rounded-full bg-emerald-400 flex items-center justify-center flex-shrink-0">
                        <Plus size={18} className="text-[#0a0a0a]" strokeWidth={3} />
                    </span>
                </button>
            )}

            <DriverTabs
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                requestsCount={pendingRides.length + (myCurrentRide ? 1 : 0)}
                historyCount={historyRides.length}
                vehicleAssignment={vehicleAssignment}
                onOpenVehicleSwitch={handleOpenVehicleSwitchWithCloseChat}
                chatAvailable={!!myCurrentRide}
                chatOpen={showChat}
                onOpenChat={handleOpenChat}
                chatUnreadCount={chatUnreadCount}
            />

            <CreateRideModal
                isOpen={showCreateModal}
                isCreating={isCreatingRide}
                rideData={manualRideData}
                locations={locations}
                onClose={handleCloseCreateModal}
                onDataChange={setManualRideData}
                onSubmit={handleCreateManualRide}
            />

            {/* Chat Widget for Driver — single guest or per-guest selector for merged rides */}
            {myCurrentRide && showChat && (() => {
                const rooms = myCurrentRide.roomNumber?.includes('+')
                    ? myCurrentRide.roomNumber.split('+').map(r => r.trim())
                    : [myCurrentRide.roomNumber];
                const activeRoom = chatRoomNumber && rooms.includes(chatRoomNumber)
                    ? chatRoomNumber
                    : rooms[0];

                if (rooms.length > 1 && !chatRoomNumber) {
                    // Show room selector bottom sheet for merged rides
                    return (
                        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={handleCloseChat}>
                            <div
                                className="w-full max-w-md bg-white rounded-t-[28px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] animate-in slide-in-from-bottom duration-300"
                                onClick={e => e.stopPropagation()}
                            >
                                <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
                                <div className="mb-3">
                                    <span className="font-barlow text-[10px] font-semibold text-emerald-600 uppercase tracking-[0.2em]">
                                        Chat
                                    </span>
                                    <h3 className="font-instrument italic text-[24px] leading-tight tracking-[-0.02em] text-[#0a0a0a]">
                                        {t('driver_chat_select_guest')}
                                    </h3>
                                </div>
                                <div className="space-y-2">
                                    {rooms.map(room => (
                                        <button
                                            key={room}
                                            onClick={() => setChatRoomNumber(room)}
                                            className="w-full text-left px-4 py-3.5 rounded-2xl bg-gray-50 hover:bg-gray-100 active:bg-gray-200 border border-black/5 font-barlow font-semibold text-[14px] text-[#0a0a0a] touch-manipulation active:scale-[0.98] transition-all min-h-[52px] tracking-tight"
                                        >
                                            {t('driver_chat_room_label').replace('{room}', room)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                }

                return (
                    <ServiceChat
                        serviceType="BUGGY"
                        roomNumber={activeRoom}
                        label={rooms.length > 1
                            ? `${t('driver_chat_room_label').replace('{room}', activeRoom!)}`
                            : t('driver_chat_room_label').replace('{room}', activeRoom!)}
                        autoOpen={true}
                        userRole="driver"
                        onClose={() => {
                            if (rooms.length > 1) {
                                setChatRoomNumber(null); // back to selector
                            } else {
                                handleCloseChat();
                            }
                        }}
                        fullScreen={true}
                        reserveBottomNav={true}
                    />
                );
            })()}

        </div>
    );
};

export default DriverPortal;
