// Migrated from components/BuggyBooking/MergedTripDetails.tsx
import React, { useMemo } from 'react';
import { Link2 } from 'lucide-react';
import { RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { buildSegmentActions } from '../../../../utils/mergedRideProgress';

interface MergedTripDetailsProps { activeRide: RideRequest; roomNumber?: string; accentColor: string; }

const CarIcon = ({ size, color }: { size: number; color: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
    <circle cx="7" cy="17" r="2" /><path d="M9 17h6" /><circle cx="17" cy="17" r="2" />
  </svg>
);

export const MergedTripDetails: React.FC<MergedTripDetailsProps> = ({ activeRide, roomNumber, accentColor }) => {
  const { t } = useTranslation();
  if (!activeRide.isMerged || !activeRide.segments?.length) return null;
  const myRoom = roomNumber || '';
  const progress = activeRide.mergedProgress ?? 0;

  const actions = useMemo(() => buildSegmentActions(activeRide.segments!), [activeRide.segments]);

  const segmentStates = useMemo(() => {
    const states: Array<{ isDone: boolean; isActive: boolean }> = [];
    for (let idx = 0; idx < activeRide.segments!.length; idx++) {
      const segActions = actions.filter(a => a.segmentIdx === idx);
      const allDone = segActions.length > 0 && segActions.every((_, ai) => {
        const globalIdx = actions.indexOf(segActions[ai]);
        return progress > globalIdx;
      });
      const anyActive = segActions.some((_, ai) => {
        const globalIdx = actions.indexOf(segActions[ai]);
        return progress === globalIdx;
      });
      states.push({ isDone: allDone, isActive: anyActive });
    }
    return states;
  }, [actions, progress, activeRide.segments]);

  return (
    <div className="px-2 pb-2 pt-1.5">
      <div className="flex items-center gap-1 mb-1.5">
        <Link2 className="w-3 h-3" style={{ color: accentColor }} />
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: accentColor }}>{t('merged_trip_route')}</span>
      </div>
      <div className="space-y-1">
        {activeRide.segments!.map((seg, idx) => {
          const { isDone, isActive } = segmentStates[idx];
          const isMySegment = seg.onBoard.some((g) => g.roomNumber === myRoom);
          const textColor = isDone ? '#9ca3af' : isActive ? '#065f46' : '#374151';
          return (
            <div key={idx} className="flex items-center gap-1.5 rounded-md px-2 py-1" style={{ background: isActive ? 'rgba(16,185,129,0.07)' : isDone ? 'rgba(107,114,128,0.04)' : 'transparent', borderLeft: isMySegment || isActive ? `2px solid ${accentColor}` : '2px solid transparent' }}>
              <div className="flex-shrink-0">
                {isDone ? <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg> : isActive ? <CarIcon size={12} color={accentColor} /> : <span className="w-2.5 h-2.5 rounded-full border-[1.5px] inline-block" style={{ borderColor: 'rgba(107,114,128,0.4)' }} />}
              </div>
              <span className="text-xs font-medium min-w-0" style={{ color: textColor, wordBreak: 'break-word' }}>{seg.from}</span>
              <span className="text-gray-400 text-[10px] flex-shrink-0">→</span>
              <span className="text-xs font-bold min-w-0" style={{ color: textColor, wordBreak: 'break-word' }}>{seg.to}</span>
              {isMySegment && <span className="text-[11px] font-bold ml-auto flex-shrink-0 px-1.5 py-0.5 rounded" style={{ background: `${accentColor}15`, color: accentColor }}>{t('merged_trip_you')}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
