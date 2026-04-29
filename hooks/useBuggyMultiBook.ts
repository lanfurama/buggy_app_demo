// Handles multi-buggy split booking when guest count exceeds MAX_GUESTS_PER_BUGGY
import { useCallback } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { unlockGuestAudioContext } from '../utils/buggyUtils';

const MAX_GUESTS_PER_BUGGY = 7;
const MAX_NOTE_LENGTH = 100;

interface Params {
  pickup: string;
  destination: string;
  guestCount: number;
  notes: string;
  isBooking: boolean;
  bookRide: (pickup: string, destination: string, count: number, notes?: string, allowSplit?: boolean) => Promise<void>;
  onValidationError: (message: string) => void;
  onSplitSuccess: (count: number) => void;
  onBookError: () => void;
  onUnlockAndPlay: () => void;
}

export function useBuggyMultiBook({
  pickup, destination, guestCount, notes, isBooking, bookRide,
  onValidationError, onSplitSuccess, onBookError, onUnlockAndPlay,
}: Params) {
  const { t } = useTranslation();

  const handleBook = useCallback(async () => {
    if (!destination || isBooking) return;
    if (pickup === destination) { onValidationError(t('pickup_destination_same_error')); return; }
    if (!pickup?.trim() || !destination?.trim()) {
      onValidationError(t('pickup_destination_required') || 'Please select both pickup and destination');
      return;
    }
    unlockGuestAudioContext();
    onUnlockAndPlay();
    try {
      if (guestCount <= MAX_GUESTS_PER_BUGGY) {
        await bookRide(pickup, destination, guestCount, notes || undefined);
      } else {
        const numberOfOrders = Math.ceil(guestCount / MAX_GUESTS_PER_BUGGY);
        let remainingGuests = guestCount;
        for (let i = 0; i < numberOfOrders; i++) {
          const guestsForThisOrder = Math.min(remainingGuests, MAX_GUESTS_PER_BUGGY);
          const splitSuffix = ` [${i + 1}/${numberOfOrders}, ${guestsForThisOrder} ${guestsForThisOrder === 1 ? t('guest') : t('guests')}]`;
          const maxBaseLength = MAX_NOTE_LENGTH - splitSuffix.length;
          const baseNotes = (notes || '').slice(0, maxBaseLength);
          const orderNotes = numberOfOrders > 1 ? `${baseNotes}${splitSuffix}`.trim() : notes || undefined;
          await bookRide(pickup, destination, guestsForThisOrder, orderNotes, i > 0);
          remainingGuests -= guestsForThisOrder;
          if (i < numberOfOrders - 1) await new Promise(resolve => setTimeout(resolve, 300));
        }
        onSplitSuccess(numberOfOrders);
      }
    } catch {
      onBookError();
    }
  }, [pickup, destination, guestCount, notes, isBooking, bookRide, t,
    onValidationError, onSplitSuccess, onBookError, onUnlockAndPlay]);

  return { handleBook };
}
