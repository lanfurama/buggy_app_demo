// Extracted from BuggyBooking.tsx — rendered when the guest has no active ride.
// Handles: loading state, room-cap message, booking form.
import React from 'react';
import Loading from '../../../Loading';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { BookingForm } from './BookingForm';
import type { RoomRideCapResult } from '../hooks/useRoomRideCap';


interface BuggyIdleViewProps {
  isLoadingRide: boolean;
  bookingState: ReturnType<typeof import('../hooks/useBuggyBookingState').useBuggyBookingState>;
  roomCap: RoomRideCapResult;
  isBooking: boolean;
  maxGuestsPerVehicle: number;
  handleBook: () => void;
  setNotification: (n: { message: string; type: 'success' | 'info' | 'warning' }) => void;
}

const RoomCapMessage: React.FC<{ roomNumber: string; activeCount: number; limit: number }> = ({ roomNumber, activeCount, limit }) => {
  const { t } = useTranslation();
  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div
        className="p-6 text-center max-w-xs w-full"
        style={{
          background: '#fffcf5',
          borderRadius: '20px',
          boxShadow: '0 2px 20px rgba(0,0,0,0.07)',
          border: '1px solid rgba(196,138,58,0.25)',
        }}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3"
          style={{ background: 'rgba(196,138,58,0.1)', border: '1px solid rgba(196,138,58,0.25)' }}
        >
          <span className="text-2xl">🚗</span>
        </div>
        <h3 className="text-base font-bold mb-2" style={{ color: '#1c1409' }}>
          {(t('room_ride_limit_reached') || 'Room {room} has reached the maximum of {limit} active buggy bookings').replace('{room}', roomNumber).replace('{limit}', String(limit))}
        </h3>
        <p className="text-sm mb-4" style={{ color: '#9e8c78' }}>
          {t('room_ride_limit_message') || 'Please wait for a current ride to complete before booking again.'}
        </p>
        <div
          className="inline-block px-4 py-2 rounded-2xl"
          style={{ background: 'rgba(196,138,58,0.1)', border: '1px solid rgba(196,138,58,0.25)' }}
        >
          <span className="text-sm font-semibold" style={{ color: '#a3712a' }}>
            {(t('room_ride_count_label') || 'Current bookings: {count}/{limit}').replace('{count}', String(activeCount)).replace('{limit}', String(limit))}
          </span>
        </div>
      </div>
    </div>
  );
};

export const BuggyIdleView: React.FC<BuggyIdleViewProps> = ({ isLoadingRide, bookingState, roomCap, isBooking, maxGuestsPerVehicle, handleBook, setNotification }) => {
  const { t } = useTranslation();

  if (isLoadingRide || bookingState.isLoadingLocations || roomCap.isLoading) {
    return <div className="flex-1 flex items-center justify-center"><Loading size="md" message={t('loading') || 'Loading...'} /></div>;
  }
  if (roomCap.isAtLimit) {
    return <RoomCapMessage roomNumber={bookingState.pickup.replace('Villa ', '')} activeCount={roomCap.activeCount} limit={roomCap.limit} />;
  }
  return (
    <BookingForm
      pickup={bookingState.pickup} destination={bookingState.destination}
      guestCount={bookingState.guestCount} notes={bookingState.notes}
      locations={bookingState.locations} isDetectingLocation={bookingState.isDetectingLocation}
      isBooking={isBooking} maxGuestsPerVehicle={maxGuestsPerVehicle}
      showPickupDropdown={bookingState.showPickupDropdown}
      showDestinationDropdown={bookingState.showDestinationDropdown}
      onPickupChange={bookingState.setPickup}
      onSwap={() => {
        const prev = bookingState.pickup;
        bookingState.setPickup(bookingState.destination);
        bookingState.setDestination(prev);
      }}
      onDestinationChange={(d) => {
        if (d === bookingState.pickup) {
          setNotification({ message: t('pickup_destination_same_error'), type: 'warning' });
          return;
        }
        bookingState.setDestination(d);
      }}
      onGuestCountChange={bookingState.setGuestCount} onNotesChange={bookingState.setNotes}
      onBook={handleBook} onShowPickupDropdown={bookingState.setShowPickupDropdown}
      onShowDestinationDropdown={bookingState.setShowDestinationDropdown}
      onValidationError={(msg) => setNotification({ message: msg, type: 'warning' })}
    />
  );
};
