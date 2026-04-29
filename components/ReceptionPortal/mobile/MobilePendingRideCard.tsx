import React from 'react';
import { Clock, MapPin, Users, ChevronRight } from 'lucide-react';
import { RideRequest } from '../../../types';
import { useTranslation } from '../../../contexts/LanguageContext';
import { displayDestination } from '../../../utils/destinationDisplay';

interface MobilePendingRideCardProps {
  ride: RideRequest;
  waitTimeSeconds: number;
  onTap: (ride: RideRequest) => void;
}

/** Format seconds into human-readable wait time. */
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

/**
 * Compact ride card optimized for mobile.
 * Shows route, room, guest count, and wait time in a single touch-friendly row.
 */
const MobilePendingRideCard: React.FC<MobilePendingRideCardProps> = ({
  ride,
  waitTimeSeconds,
  onTap,
}) => {
  const { t } = useTranslation();
  const urgency = getUrgency(waitTimeSeconds);
  const style = URGENCY_STYLES[urgency];

  return (
    <button
      type="button"
      onClick={() => onTap(ride)}
      className={`w-full ${style.bg} ${style.border} border rounded-xl p-3 flex items-center gap-3 touch-manipulation active:scale-[0.98] transition-transform text-left`}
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
    </button>
  );
};

export default MobilePendingRideCard;
