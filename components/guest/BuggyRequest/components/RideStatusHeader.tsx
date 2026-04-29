// Migrated from components/BuggyBooking/RideStatusHeader.tsx
import React from 'react';
import { Car } from 'lucide-react';
import { BuggyStatus, RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface RideStatusHeaderProps {
  activeRide: RideRequest;
  statusLabel: string;
  statusSubtitle: string;
  accentBg: string;
  accentBorder: string;
  accentColor: string;
  isCompleted: boolean;
  isSearching: boolean;
  isPrimary: boolean;
  renderTimers?: React.ReactNode;
}

export const RideStatusHeader: React.FC<RideStatusHeaderProps> = ({
  activeRide: _activeRide, statusLabel, statusSubtitle, accentBg, accentBorder, accentColor,
  isCompleted, isSearching, isPrimary, renderTimers,
}) => {
  const { t: _t } = useTranslation();
  return (
    <div
      className="px-3 py-2.5 flex items-center justify-between gap-2.5"
      style={{
        background: `linear-gradient(135deg, ${accentBg} 0%, rgba(255,252,245,0) 100%)`,
        borderBottom: `1px solid ${accentBorder}`,
      }}
    >
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        {/* Status icon */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 relative"
          style={{ background: accentBg, border: `1.5px solid ${accentBorder}` }}
        >
          {isCompleted ? (
            <svg className="w-5 h-5" fill="none" stroke={accentColor} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <Car className="w-5 h-5" style={{ color: accentColor }} strokeWidth={2.25} />
          )}
          {isSearching && (
            <span
              className="absolute inset-0 rounded-xl"
              style={{ background: accentBg, opacity: 0.5, animation: 'ping 1.5s cubic-bezier(0,0,0.2,1) infinite' }}
            />
          )}
        </div>

        {/* Status text */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="text-sm font-bold"
              style={{ color: '#1c1409', letterSpacing: '0.005em' }}
            >
              {statusLabel}
            </span>
            {(isPrimary || isSearching) && !isCompleted && (
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ background: accentColor, animation: 'pulse 2s ease infinite' }}
              />
            )}
          </div>
          <p
            className="text-xs mt-0.5 leading-snug line-clamp-2"
            style={{ color: '#9e8c78' }}
          >
            {statusSubtitle}
          </p>
        </div>
      </div>

      {/* Timers slot */}
      {renderTimers}
    </div>
  );
};
