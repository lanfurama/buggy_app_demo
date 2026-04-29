// Migrated from components/BuggyBooking/BuggyBooking.tsx — orchestrator only, no render logic.
import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { Car, Navigation } from 'lucide-react';
import { BuggyStatus } from './types';
import type { BuggyRequestProps, RideRequest } from './types';
import ServiceChat from '../../ServiceChat';
import { useTranslation } from '../../../contexts/LanguageContext';
import { mergeGuestUi } from '../../../config/guestUi';
import { GuestAssetIcon } from '../../GuestAssetIcon';
import LocationDetectionModal from '../../LocationDetectionModal';
import GpsBlockedScreen from '../../GpsBlockedScreen';
import { NotificationToast } from '../../NotificationToast';
import { RideCancelDialog } from './components/RideCancelDialog';
import { RideStatusCard } from './components/RideStatusCard';
import { BuggyIdleView } from './components/BuggyIdleView';
import { RideRatingSheet } from './components/RideRatingSheet';
import { useRideStatus } from './hooks/useRideStatus';
import { useRideTimers } from './hooks/useRideTimers';
import { useRideBooking } from './hooks/useRideBooking';
import { useDriverName } from './hooks/useDriverName';
import { useRideCancel } from './hooks/useRideCancel';
import { useRideETA } from './hooks/useRideETA';
import { useBuggyBookingState } from './hooks/useBuggyBookingState';
import { useDriverLocation } from './hooks/useDriverLocation';
import { useGuestPosition } from './hooks/useGuestPosition';
import { useBuggyUnreadChat } from './hooks/useBuggyUnreadChat';
import { useBuggyMultiBook } from './hooks/useBuggyMultiBook';
import { useVehicleCapacity } from './hooks/useVehicleCapacity';
import { useRoomRideCap } from './hooks/useRoomRideCap';
import { playGuestNotificationFeedback, unlockGuestAudioContext } from '../../../utils/buggyUtils';
import { resolveLocationCoordinates } from '../../../services/locationService';
import { isMergedGuestDroppedOff } from '../../../utils/mergedRideProgress';

type Notif = { message: string; type: 'success' | 'info' | 'warning' };

/** Map status → pill label key + color */
const STATUS_PILL: Record<string, { labelKey: string; color: string }> = {
  [BuggyStatus.SEARCHING]: { labelKey: 'status_searching',  color: '#f59e0b' },
  [BuggyStatus.ASSIGNED]:  { labelKey: 'status_assigned',   color: '#3b82f6' },
  [BuggyStatus.ARRIVING]:  { labelKey: 'status_arriving',   color: '#8b5cf6' },
  [BuggyStatus.ON_TRIP]:   { labelKey: 'status_on_trip',    color: '#059669' },
};

const BuggyRequestModule: React.FC<BuggyRequestProps> = ({ user, onBack }) => {
  const { t, resortConfig } = useTranslation();
  const guestUi = useMemo(() => mergeGuestUi(resortConfig), [resortConfig]);
  const [showChat, setShowChat] = useState(false);
  const [notification, setNotification] = useState<Notif | null>(null);
  const [ratingRideId, setRatingRideId] = useState<string | null>(null);
  const soundEnabled = localStorage.getItem('guest_sound_enabled') !== 'false';
  const vibrateEnabled = localStorage.getItem('guest_vibrate_enabled') !== 'false';
  const audioUnlockedRef = useRef(false);
  // Track previous ride to detect completion transition
  const prevMyRideRef = useRef<RideRequest | undefined>(undefined);
  // Remember which ride id we've already prompted for rating so the rating
  // sheet never opens twice for the same trip (e.g. once on mid-merge dropoff,
  // then again when the whole merge completes).
  const ratedRideIdRef = useRef<string | null>(null);

  const ensureAudio = () => { if (!audioUnlockedRef.current) { audioUnlockedRef.current = true; unlockGuestAudioContext(); } };
  const playFB = useCallback(() => playGuestNotificationFeedback(soundEnabled, vibrateEnabled), [soundEnabled, vibrateEnabled]);

  const { activeRide, isLoading: isLoadingRide, sharedRidesInfo, refresh: refreshRideStatus } = useRideStatus({ roomNumber: user.roomNumber, onNotification: (m, ty) => setNotification({ message: m, type: ty }), playNotificationSound: playFB, t });
  // Merged rides store guest_name as "NameA + NameB" on the base row (see useDriverMerge.ts).
  // Fall back to splitting on ' + ' so the base ride's owner still matches their own lastName.
  const myRide = activeRide && (
    activeRide.guestName === user.lastName ||
    activeRide.guestName?.split(' + ').includes(user.lastName)
  ) ? activeRide : undefined;
  // Always poll cap: when idle → enforce booking limit; when active → detect split bookings
  const roomCap = useRoomRideCap(user.roomNumber, false);
  const driverName = useDriverName(myRide);
  const { unreadChatCount: _unread } = useBuggyUnreadChat({ roomNumber: user.roomNumber, activeRide: myRide, showChat, onNewMessage: () => { playFB(); setNotification({ message: t('new_message_from_driver') || `New message from ${driverName || t('driver')}`, type: 'info' }); } });

  const maxGuestsPerVehicle = useVehicleCapacity();
  const bookingState = useBuggyBookingState(user.roomNumber, !!myRide);
  const { elapsedTime, arrivingElapsedTime } = useRideTimers(myRide);
  const { isBooking, bookRide, cancelRide, cancelAllRides } = useRideBooking({ user, onRideCreated: () => {}, onRideCancelled: () => { bookingState.setDestination(''); refreshRideStatus(); } });

  useRideETA(myRide, bookingState.locations);
  const driverLocation = useDriverLocation(myRide);
  const guestPosition = useGuestPosition(!!myRide && myRide.status !== BuggyStatus.COMPLETED && myRide.status !== BuggyStatus.SEARCHING);
  const pickupCoords = useMemo(() => myRide?.pickup && bookingState.locations.length ? resolveLocationCoordinates(myRide.pickup, bookingState.locations) : null, [myRide?.pickup, bookingState.locations]);
  const { handleCancel, canCancel, pendingConfirm, dismissConfirm } = useRideCancel({ activeRide: myRide, elapsedTime, arrivingElapsedTime, cancelRide, cancelAllRides, roomActiveCount: roomCap.activeCount, roomNumber: user.roomNumber, onNotification: (m, ty) => setNotification({ message: m, type: ty }), t });
  const { handleBook } = useBuggyMultiBook({ pickup: bookingState.pickup, destination: bookingState.destination, guestCount: bookingState.guestCount, notes: bookingState.notes, isBooking, maxGuestsPerVehicle, bookRide, onValidationError: (msg) => setNotification({ message: msg, type: 'warning' }), onSplitSuccess: (n) => setNotification({ message: t('orders_split_success')?.replace('{count}', String(n)) || `Created ${n} orders`, type: 'info' }), onBookError: () => setNotification({ message: t('failed_to_request_ride'), type: 'warning' }), onUnlockAndPlay: playFB, onSuccessReset: () => { bookingState.setDestination(''); bookingState.setGuestCount(1); bookingState.setNotes(''); } });

  useEffect(() => { if (myRide) bookingState.setShowGpsModal(false); if (!myRide) setShowChat(false); }, [!!myRide]);
  useEffect(() => { if (!notification) return; const id = setTimeout(() => setNotification(null), 5000); return () => clearTimeout(id); }, [notification]);

  // Merged rides stay at ARRIVING status end-to-end (see
  // api/_utils/rideUpdateFieldBuilder.ts) — per-guest completion is tracked
  // only via mergedProgress. Derive whether THIS guest has already been
  // dropped off so their pill/banner/rating no longer pretend the driver is
  // still arriving for them.
  const droppedOffFromMerge = isMergedGuestDroppedOff(myRide, user.roomNumber);

  // Prompt rating at three moments, de-duplicated by ride id so each trip
  // only asks once:
  //   1. Solo ride completion: prev was ON_TRIP, now the ride is gone.
  //   2. Merged trip fully completed: prev was ARRIVING + isMerged, now gone
  //      (merged trips never pass through ON_TRIP — covers the last passenger).
  //   3. Merged mid-trip dropoff for THIS guest: progress just advanced past
  //      their DROPOFF action (status still reads ARRIVING backend-side).
  useEffect(() => {
    const prev = prevMyRideRef.current;
    const wasDropped = isMergedGuestDroppedOff(prev, user.roomNumber);

    const triggerRating = (id: string) => {
      if (ratingRideId || ratedRideIdRef.current === id) return;
      setRatingRideId(id);
      ratedRideIdRef.current = id;
    };

    if (prev?.status === BuggyStatus.ON_TRIP && !myRide) {
      triggerRating(prev.id);
    } else if (prev?.isMerged && prev.status === BuggyStatus.ARRIVING && !myRide) {
      triggerRating(prev.id);
    } else if (myRide && droppedOffFromMerge && !wasDropped) {
      triggerRating(myRide.id);
    }

    prevMyRideRef.current = myRide;
  }, [myRide?.id, myRide?.status, myRide?.mergedProgress, droppedOffFromMerge, ratingRideId, user.roomNumber]);

  // Arriving banner — shown when status transitions to ARRIVING, but hide
  // once this guest has already been dropped off in a merged trip.
  const isArriving = myRide?.status === BuggyStatus.ARRIVING && !droppedOffFromMerge;
  const statusPill = myRide
    ? (droppedOffFromMerge
        ? { labelKey: 'arrived', color: '#059669' }
        : STATUS_PILL[myRide.status] ?? null)
    : null;

  // GPS denied and no active ride — block booking
  if (bookingState.gpsDenied && !activeRide) {
    return (
      <GpsBlockedScreen
        onExit={onBack}
        exitLabel="Go Back"
        exitIcon="back"
        theme="guest"
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 relative overflow-hidden" onClick={ensureAudio} onTouchStart={ensureAudio}>
      {/* Header */}
      <div className="bg-gradient-to-b from-slate-800 to-slate-900 flex-shrink-0 shadow-sm border-b border-white/10">
        <div className="px-1 py-0.5 flex items-center justify-between gap-2">
          <button onClick={onBack} className="text-white/95 active:bg-white/15 hover:bg-white/10 rounded-lg p-2 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors -ml-0.5">
            <GuestAssetIcon asset={guestUi.buggy.navigation} defaultIconName="Navigation" FallbackIcon={Navigation} size={22} className="rotate-180" strokeWidth={2.25} />
          </button>
          <div className="flex flex-col items-center min-w-0 flex-1 text-center">
            <h2 className="text-base sm:text-lg font-semibold text-white tracking-tight flex items-center justify-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                <GuestAssetIcon asset={guestUi.buggy.car} defaultIconName="Car" FallbackIcon={Car} size={20} className="text-emerald-300" strokeWidth={2.25} />
              </span>
              <span className="truncate">{t('buggy_service')}</span>
            </h2>
            {/* Status pill */}
            {statusPill && (
              <span className="mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide" style={{ background: `${statusPill.color}22`, color: statusPill.color, border: `1px solid ${statusPill.color}44` }}>
                {t(statusPill.labelKey)}
              </span>
            )}
          </div>
          <div className="w-11 min-w-[44px]" />
        </div>
      </div>

      {/* Split-booking banner — shown when the room has > 1 active ride */}
      {myRide && roomCap.activeCount > 1 && (
        <div className="flex-shrink-0 mx-2 mt-1.5 px-3 py-2 rounded-xl flex items-center gap-2.5" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
          <span className="text-base flex-shrink-0">🚗🚗</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-blue-700 leading-tight">{t('split_cars_active').replace('{count}', String(roomCap.activeCount))}</p>
            <p className="text-[10px] text-blue-500 leading-tight mt-0.5">{t('split_cars_active_sub').replace('{count}', String(roomCap.activeCount))}</p>
          </div>
        </div>
      )}

      {/* Arriving banner */}
      {isArriving && (
        <div className="flex-shrink-0 mx-2 mt-1.5 px-3 py-2.5 rounded-xl flex items-center gap-2.5 animate-pulse" style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', boxShadow: '0 4px 16px rgba(124,58,237,0.35)' }}>
          <span className="text-xl flex-shrink-0">🚗</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-white leading-tight">{t('buggy_arriving_banner_title')}</p>
            <p className="text-xs text-purple-200 leading-tight mt-0.5">{t('buggy_arriving_banner_sub')}</p>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-white flex-shrink-0" style={{ animation: 'ping 1s cubic-bezier(0,0,0.2,1) infinite' }} />
        </div>
      )}

      {myRide ? (
        <div className="flex-1 overflow-y-auto px-2 pt-1.5" style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom))' }}>
          <RideStatusCard activeRide={myRide} elapsedTime={elapsedTime} arrivingElapsedTime={arrivingElapsedTime} sharedRidesInfo={sharedRidesInfo} canCancel={!!canCancel && !droppedOffFromMerge} onCancel={handleCancel} driverName={driverName} roomNumber={user.roomNumber} onChatToggle={setShowChat} isChatOpen={showChat} driverLocation={driverLocation} pickupCoords={pickupCoords} guestPosition={guestPosition} droppedOffFromMerge={droppedOffFromMerge} />
        </div>
      ) : (
        <BuggyIdleView isLoadingRide={isLoadingRide} bookingState={bookingState} roomCap={roomCap} isBooking={isBooking} maxGuestsPerVehicle={maxGuestsPerVehicle} handleBook={handleBook} setNotification={setNotification} />
      )}

      {myRide && myRide.status !== BuggyStatus.SEARCHING && showChat && <ServiceChat serviceType="BUGGY" roomNumber={user.roomNumber} label={driverName} hideFloatingButton={true} isOpen={showChat} onToggle={setShowChat} />}
      {notification && <NotificationToast message={notification.message} type={notification.type} onDismiss={() => setNotification(null)} />}
      {pendingConfirm && myRide && <RideCancelDialog message={pendingConfirm.message} onConfirm={pendingConfirm.onConfirm} onDismiss={dismissConfirm} />}
      <LocationDetectionModal isOpen={!activeRide && bookingState.showGpsModal} gpsDenied={bookingState.gpsDenied} onCancel={() => bookingState.setShowGpsModal(false)} onManualSelect={() => { bookingState.setShowGpsModal(false); bookingState.setLocationOverridden(true); bookingState.setShowPickupDropdown(true); }} />

      {/* Post-ride rating sheet */}
      {ratingRideId && <RideRatingSheet rideId={ratingRideId} onDone={() => setRatingRideId(null)} />}
    </div>
  );
};

export default BuggyRequestModule;
