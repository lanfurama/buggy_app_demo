// Extracted from components/ServiceHistory.tsx — rating and lost item submission logic.
import { useState, useCallback } from 'react';
import { rateServiceRequest, updateRideNotes, getRideById, getUsers, sendNotification } from '../../../../services/dataService';
import { UserRole } from '../../../../types';
import { useTranslation } from '../../../../contexts/LanguageContext';

export const useServiceHistory = (onHistoryUpdate?: () => void) => {
  const { t } = useTranslation();
  const [activeRatingId, setActiveRatingId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [showLostItemModal, setShowLostItemModal] = useState(false);
  const [lostItemRideId, setLostItemRideId] = useState<string | null>(null);
  const [lostItemDescription, setLostItemDescription] = useState('');
  const [isSubmittingLostItem, setIsSubmittingLostItem] = useState(false);

  const openRating = useCallback((id: string) => { setActiveRatingId(id); setRatingValue(5); setRatingComment(''); }, []);
  const closeRating = useCallback(() => { setActiveRatingId(null); setRatingValue(5); setRatingComment(''); }, []);
  const openLostItem = useCallback((rideId: string) => { setLostItemRideId(rideId); setLostItemDescription(''); setShowLostItemModal(true); }, []);
  const closeLostItem = useCallback(() => { setShowLostItemModal(false); setLostItemRideId(null); setLostItemDescription(''); }, []);

  const submitRating = useCallback(async (id: string, requestType?: string) => {
    if (isSubmittingRating) return;
    setIsSubmittingRating(true);
    try {
      await rateServiceRequest(id, ratingValue, ratingComment, requestType);
      closeRating();
      onHistoryUpdate?.();
    } catch (err) { console.error('Failed to submit rating:', err); }
    finally { setIsSubmittingRating(false); }
  }, [isSubmittingRating, ratingValue, ratingComment, closeRating, onHistoryUpdate]);

  const submitLostItem = useCallback(async () => {
    if (!lostItemRideId || !lostItemDescription.trim() || isSubmittingLostItem) return;
    setIsSubmittingLostItem(true);
    try {
      const ride = await getRideById(lostItemRideId);
      if (!ride) throw new Error('Ride not found');
      const note = `[Lost Item Report - ${new Date().toLocaleString()}] ${lostItemDescription.trim()}`;
      await updateRideNotes(lostItemRideId, ride.notes ? `${ride.notes}\n${note}` : note);
      try {
        const users = await getUsers();
        const msg = `Room ${ride.roomNumber} (${ride.guestName}) reported a lost item on buggy ride from ${ride.pickup} to ${ride.destination}: ${lostItemDescription.trim()}`;
        for (const u of users.filter(u => u.role === UserRole.RECEPTION || u.role === UserRole.ADMIN || u.role === UserRole.SUPERVISOR))
          await sendNotification(u.roomNumber, 'Lost Item Report - Buggy Service', msg, 'WARNING');
        const driver = ride.driverId ? users.find(u => u.id === ride.driverId) : null;
        if (driver) await sendNotification(driver.roomNumber, 'Lost Item Report - Your Buggy Ride', msg, 'WARNING');
        else for (const d of users.filter(u => u.role === UserRole.DRIVER))
          await sendNotification(d.roomNumber, 'Lost Item Report - Buggy Service', msg, 'WARNING');
      } catch { /* notifications best-effort */ }
      closeLostItem();
      onHistoryUpdate?.();
    } catch (err) { console.error('Failed to submit lost item:', err); }
    finally { setIsSubmittingLostItem(false); }
  }, [lostItemRideId, lostItemDescription, isSubmittingLostItem, closeLostItem, onHistoryUpdate]);

  return { activeRatingId, ratingValue, ratingComment, isSubmittingRating, showLostItemModal, lostItemDescription, isSubmittingLostItem, openRating, closeRating, openLostItem, closeLostItem, setRatingValue, setRatingComment, setLostItemDescription, submitRating, submitLostItem, t };
};
