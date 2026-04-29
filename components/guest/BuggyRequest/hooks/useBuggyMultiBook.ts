// Migrated from hooks/useBuggyMultiBook.ts
// Auto-splits bookings when guestCount exceeds average vehicle capacity.
import { useCallback } from 'react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { unlockGuestAudioContext } from '../../../../utils/buggyUtils';
import type { RideRequest } from '../types';
const MAX_NOTE_LENGTH = 100;
// DB check constraint: guest_count <= 7 — never send more than this per individual ride
const DB_MAX_GUESTS_PER_RIDE = 7;

interface Params {
  pickup: string;
  destination: string;
  guestCount: number;
  notes: string;
  isBooking: boolean;
  maxGuestsPerVehicle: number;
  bookRide: (pickup: string, destination: string, count: number, notes?: string, allowSplit?: boolean) => Promise<RideRequest | null>;
  onValidationError: (msg: string) => void;
  onSplitSuccess: (count: number) => void;
  onBookError: () => void;
  onUnlockAndPlay: () => void;
  onSuccessReset: () => void;
}

export const useBuggyMultiBook = ({
  pickup, destination, guestCount, notes, isBooking, maxGuestsPerVehicle, bookRide,
  onValidationError, onSplitSuccess, onBookError, onUnlockAndPlay, onSuccessReset,
}: Params) => {
  const { t } = useTranslation();

  const handleBook = useCallback(async () => {
    if (!destination || isBooking) return;
    if (pickup === destination) { onValidationError(t('pickup_destination_same_error')); return; }
    if (!pickup?.trim() || !destination?.trim()) {
      onValidationError(t('pickup_destination_required') || 'Please select both pickup and destination'); return;
    }
    unlockGuestAudioContext();
    onUnlockAndPlay();
    try {
      // Effective per-ride cap: lower of vehicle capacity and DB hard limit
      const perRideCap = Math.min(maxGuestsPerVehicle, DB_MAX_GUESTS_PER_RIDE);
      if (guestCount <= perRideCap) {
        await bookRide(pickup, destination, guestCount, notes || undefined);
        onSuccessReset();
      } else {
        const n = Math.ceil(guestCount / perRideCap);
        let remaining = guestCount;
        for (let i = 0; i < n; i++) {
          const count = Math.min(remaining, perRideCap);
          const suffix = ` [${i + 1}/${n}, ${count} ${count === 1 ? t('guest') : t('guests')}]`;
          const base = (notes || '').slice(0, MAX_NOTE_LENGTH - suffix.length);
          const orderNotes = n > 1 ? `${base}${suffix}`.trim() : notes || undefined;
          // Send allowSplit: true for ALL parts of the split to bypass cap check
          await bookRide(pickup, destination, count, orderNotes, true);
          remaining -= count;
          if (i < n - 1) await new Promise((r) => setTimeout(r, 100));
        }
        onSplitSuccess(n);
        onSuccessReset();
      }
    } catch { onBookError(); }
  }, [pickup, destination, guestCount, notes, isBooking, maxGuestsPerVehicle, bookRide, t,
    onValidationError, onSplitSuccess, onBookError, onUnlockAndPlay, onSuccessReset]);

  return { handleBook };
};
