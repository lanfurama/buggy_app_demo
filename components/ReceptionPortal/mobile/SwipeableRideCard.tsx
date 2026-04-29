import React, { useRef, useState, useCallback } from 'react';
import { Clock, MapPin, Users, ChevronRight, UserPlus, XCircle } from 'lucide-react';
import { RideRequest } from '../../../types';
import { useTranslation } from '../../../contexts/LanguageContext';
import { displayDestination } from '../../../utils/destinationDisplay';

interface SwipeableRideCardProps {
  ride: RideRequest;
  waitTimeSeconds: number;
  onTap: (ride: RideRequest) => void;
  onAssign: (ride: RideRequest) => void;
  onCancel: (ride: RideRequest) => void;
}

function formatWaitTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h${Math.floor((seconds % 3600) / 60)}m`;
}

function getUrgency(seconds: number): 'normal' | 'warning' | 'urgent' {
  if (seconds >= 600) return 'urgent';
  if (seconds >= 300) return 'warning';
  return 'normal';
}

const URGENCY_STYLES = {
  urgent: { bg: 'bg-red-50', border: 'border-red-200', time: 'text-red-600' },
  warning: { bg: 'bg-orange-50', border: 'border-orange-200', time: 'text-orange-600' },
  normal: { bg: 'bg-white', border: 'border-gray-200', time: 'text-gray-500' },
};

const SWIPE_THRESHOLD = 70;

/**
 * Mobile ride card with swipe gestures.
 * Swipe right → Assign driver (green reveal)
 * Swipe left  → Cancel ride (red reveal)
 * Tap → open detail
 */
const SwipeableRideCard: React.FC<SwipeableRideCardProps> = ({
  ride,
  waitTimeSeconds,
  onTap,
  onAssign,
  onCancel,
}) => {
  const { t } = useTranslation();
  const urgency = getUrgency(waitTimeSeconds);
  const style = URGENCY_STYLES[urgency];

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const currentXRef = useRef(0);
  const swipingRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [swiping, setSwiping] = useState(false);

  const resetSwipe = useCallback(() => {
    setOffset(0);
    setSwiping(false);
    swipingRef.current = false;
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
    currentXRef.current = 0;
    swipingRef.current = false;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

    // If mostly vertical, don't swipe
    if (!swipingRef.current && Math.abs(dy) > Math.abs(dx)) return;

    if (Math.abs(dx) > 10) {
      swipingRef.current = true;
      setSwiping(true);
    }

    if (swipingRef.current) {
      // Dampen the swipe beyond threshold
      const clamped = Math.max(-140, Math.min(140, dx));
      currentXRef.current = clamped;
      setOffset(clamped);
    }
  }, []);

  const didSwipeRef = useRef(false);

  const handleTouchEnd = useCallback(() => {
    if (!swipingRef.current) return;

    didSwipeRef.current = true;

    if (currentXRef.current > SWIPE_THRESHOLD) {
      onAssign(ride);
    } else if (currentXRef.current < -SWIPE_THRESHOLD) {
      onCancel(ride);
    }

    resetSwipe();
  }, [ride, onAssign, onCancel, resetSwipe]);

  const handleClick = useCallback(() => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onTap(ride);
  }, [ride, onTap]);

  const absOffset = Math.abs(offset);
  const pct = Math.min(absOffset / SWIPE_THRESHOLD, 1);

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Background reveals */}
      {/* Right swipe → Assign (green) */}
      <div
        className="absolute inset-y-0 left-0 flex items-center pl-4 bg-emerald-500 rounded-xl transition-opacity"
        style={{ width: '50%', opacity: offset > 10 ? pct : 0 }}
      >
        <UserPlus size={20} className="text-white" />
        <span className="ml-2 text-sm font-bold text-white">{t('rp_assign_driver')}</span>
      </div>
      {/* Left swipe → Cancel (red) */}
      <div
        className="absolute inset-y-0 right-0 flex items-center justify-end pr-4 bg-red-500 rounded-xl transition-opacity"
        style={{ width: '50%', opacity: offset < -10 ? pct : 0 }}
      >
        <span className="mr-2 text-sm font-bold text-white">{t('rp_cancel')}</span>
        <XCircle size={20} className="text-white" />
      </div>

      {/* Card */}
      <div
        ref={cardRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleClick}
        className={`relative ${style.bg} ${style.border} border rounded-xl p-3 flex items-center gap-3 touch-manipulation transition-transform ${swiping ? '' : 'duration-200'}`}
        style={{ transform: `translateX(${offset}px)` }}
      >
        {/* Route info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 text-sm font-semibold text-gray-800">
            <span className="truncate max-w-[100px]">{ride.pickup}</span>
            <span className="text-gray-400 shrink-0">→</span>
            <span className="truncate max-w-[100px]">{displayDestination(ride.destination, t)}</span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {ride.roomNumber && (
              <span className="text-[11px] text-gray-500 font-medium">#{ride.roomNumber}</span>
            )}
            <span className="flex items-center gap-0.5 text-[11px] text-gray-500">
              <Users size={10} />
              {ride.guestCount || 1}
            </span>
            {ride.guestName && (
              <span className="text-[11px] text-gray-400 truncate max-w-[80px]">{ride.guestName}</span>
            )}
          </div>
        </div>

        {/* Wait time + arrow */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="text-right">
            <div className={`text-xs font-bold tabular-nums ${style.time}`}>
              {formatWaitTime(waitTimeSeconds)}
            </div>
          </div>
          <ChevronRight size={16} className="text-gray-300" />
        </div>
      </div>
    </div>
  );
};

export default SwipeableRideCard;
