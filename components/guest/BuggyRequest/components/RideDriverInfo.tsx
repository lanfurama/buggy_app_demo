// Migrated from components/BuggyBooking/RideDriverInfo.tsx
import React from 'react';
import { Car, MessageCircle, User } from 'lucide-react';
import { BuggyStatus, RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface RideDriverInfoProps {
  activeRide: RideRequest;
  driverName?: string;
  isChatOpen: boolean;
  onChatToggle: () => void;
}

export const RideDriverInfo: React.FC<RideDriverInfoProps> = ({ activeRide, driverName, isChatOpen, onChatToggle }) => {
  const { t } = useTranslation();

  // SEARCHING — animated placeholder
  if (activeRide.status === BuggyStatus.SEARCHING) {
    return (
      <div className="flex items-center gap-3 px-1 py-2">
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse"
          style={{ background: 'rgba(196,138,58,0.08)', border: '2px solid rgba(196,138,58,0.15)' }}
        >
          <User size={20} style={{ color: 'rgba(196,138,58,0.4)' }} />
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="h-3 rounded-full w-2/3 animate-pulse" style={{ background: 'rgba(196,138,58,0.1)' }} />
          <div className="h-2.5 rounded-full w-1/3 animate-pulse" style={{ background: 'rgba(196,138,58,0.07)' }} />
        </div>
      </div>
    );
  }

  // No driver info yet
  if (!activeRide.vehicleNumber && !driverName) return null;

  const initials = driverName
    ? driverName.split(' ').filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'rgba(196,138,58,0.06)', border: '1px solid rgba(196,138,58,0.22)' }}
    >
      {/* Driver row */}
      <div className="flex items-center gap-3 px-3 py-2.5">
        {/* Avatar with gold ring */}
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 font-black text-sm"
          style={{
            background: 'linear-gradient(135deg, rgba(196,138,58,0.15), rgba(163,113,42,0.12))',
            border: '2px solid rgba(196,138,58,0.45)',
            color: '#a3712a',
            letterSpacing: '0.05em',
          }}
        >
          {initials}
        </div>

        {/* Name + vehicle */}
        <div className="flex-1 min-w-0">
          {driverName && (
            <p className="font-bold text-sm truncate leading-tight" style={{ color: '#1c1409' }}>{driverName}</p>
          )}
          {activeRide.vehicleNumber && (
            <div className="flex items-center gap-1 mt-0.5">
              <Car className="w-3 h-3" style={{ color: '#c48a3a' }} strokeWidth={2.5} />
              <span className="text-xs font-bold tracking-wide" style={{ color: '#c48a3a' }}>{activeRide.vehicleNumber}</span>
            </div>
          )}
        </div>

        {/* Driver label */}
        <span
          className="uppercase flex-shrink-0"
          style={{ fontSize: '10px', fontWeight: 600, color: '#a89a85', letterSpacing: '0.08em' }}
        >
          {t('driver_label')}
        </span>
      </div>

      {/* Full-width chat button */}
      {driverName && (
        <button
          onClick={onChatToggle}
          className="w-full flex items-center justify-center gap-2 py-2.5 min-h-[44px] text-sm font-bold touch-manipulation transition-all"
          style={{
            background: isChatOpen
              ? 'linear-gradient(135deg, #c48a3a, #a3712a)'
              : 'rgba(196,138,58,0.08)',
            borderTop: '1px solid rgba(196,138,58,0.2)',
            color: isChatOpen ? '#fff' : '#a3712a',
            boxShadow: isChatOpen ? '0 -1px 0 rgba(196,138,58,0.15)' : 'none',
          }}
        >
          <MessageCircle className="w-4 h-4" />
          <span>{t('chat')}</span>
        </button>
      )}
    </div>
  );
};
