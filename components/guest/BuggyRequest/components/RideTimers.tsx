// Migrated from components/BuggyBooking/RideTimers.tsx
import React, { useState, useEffect } from 'react';
import { BuggyStatus, RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';

export const formatWaitingTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  if (mins === 0) return `${seconds}s`;
  const secs = seconds % 60;
  return secs === 0 ? `${mins}m` : `${mins}m ${secs}s`;
};

/** Self-updating trip duration that ticks every second independently. */
const useTripDuration = (pickedUpAt: number | undefined, active: boolean): number => {
  const [duration, setDuration] = useState(() =>
    pickedUpAt ? Math.max(0, Math.floor((Date.now() - pickedUpAt) / 1000)) : 0,
  );
  useEffect(() => {
    if (!active || !pickedUpAt) { setDuration(0); return; }
    const update = () => setDuration(Math.max(0, Math.floor((Date.now() - pickedUpAt) / 1000)));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [pickedUpAt, active]);
  return duration;
};

/** ETA countdown in minutes — ticks every 30s based on confirmedAt anchor. */
const useEtaCountdown = (eta: number | undefined, confirmedAt: number | undefined): number => {
  const [minsLeft, setMinsLeft] = useState<number>(eta ?? 0);

  useEffect(() => {
    if (!eta) { setMinsLeft(0); return; }
    if (!confirmedAt) { setMinsLeft(eta); return; }

    const update = () => {
      const elapsedMins = (Date.now() - confirmedAt) / 60000;
      setMinsLeft(Math.max(0, Math.round(eta - elapsedMins)));
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, [eta, confirmedAt]);

  return minsLeft;
};

interface RideTimersProps {
  activeRide: RideRequest;
  accentBg: string;
  accentBorder: string;
  accentColor: string;
}

export const RideTimers: React.FC<RideTimersProps> = ({ activeRide, accentBg, accentBorder, accentColor }) => {
  const { t } = useTranslation();
  const isOnTrip = activeRide.status === BuggyStatus.ON_TRIP && !!activeRide.pickedUpAt;
  const tripDuration = useTripDuration(activeRide.pickedUpAt, isOnTrip);
  const etaMinsLeft = useEtaCountdown(activeRide.eta, activeRide.confirmedAt);

  if ((activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) && activeRide.eta) {
    return (
      <div
        className="flex flex-col items-center px-3 py-1.5 rounded-xl flex-shrink-0"
        style={{ background: accentBg, border: `1px solid ${accentBorder}` }}
      >
        <span
          className="leading-none tabular-nums"
          style={{ fontSize: '20px', fontWeight: 900, color: accentColor, letterSpacing: '-0.02em' }}
        >
          {etaMinsLeft}
        </span>
        <span
          className="uppercase mt-0.5"
          style={{ fontSize: '9px', fontWeight: 700, color: '#a89a85', letterSpacing: '0.08em' }}
        >
          {t('buggy_eta_counting')}
        </span>
      </div>
    );
  }

  if (isOnTrip) {
    return (
      <div
        className="flex flex-col items-center px-3 py-1.5 rounded-xl flex-shrink-0"
        style={{ background: accentBg, border: `1px solid ${accentBorder}` }}
      >
        <span
          className="leading-none"
          style={{ fontSize: '16px', fontWeight: 900, color: accentColor, letterSpacing: '-0.01em' }}
        >
          {formatWaitingTime(tripDuration)}
        </span>
        <span
          className="uppercase mt-0.5"
          style={{ fontSize: '9px', fontWeight: 700, color: '#a89a85', letterSpacing: '0.08em' }}
        >
          {t('en_route_label')}
        </span>
      </div>
    );
  }

  return null;
};
