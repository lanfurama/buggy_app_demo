import React, { useState } from 'react';
import { Users, ChevronDown, ChevronUp, Car, CheckCircle } from 'lucide-react';
import { User, UserRole, RideRequest, BuggyStatus } from '../../../types';
import { useTranslation } from '../../../contexts/LanguageContext';

interface MobileDriverSummaryProps {
  users: User[];
  rides: RideRequest[];
}

/**
 * Collapsed driver fleet summary for mobile.
 * Shows "X drivers online" with expandable list.
 * Only visible on mobile (md:hidden).
 */
const MobileDriverSummary: React.FC<MobileDriverSummaryProps> = ({ users, rides }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const drivers = users.filter((u) => u.role === UserRole.DRIVER);
  const onlineDrivers = drivers.filter((d) => {
    const updatedAt = d.updatedAt ? new Date(d.updatedAt).getTime() : 0;
    return updatedAt > 0 && Date.now() - updatedAt < 30000;
  });
  const busyDriverIds = new Set(
    rides
      .filter((r) => [BuggyStatus.ASSIGNED, BuggyStatus.ARRIVING, BuggyStatus.ON_TRIP].includes(r.status))
      .map((r) => r.driverId)
      .filter(Boolean),
  );

  const availableCount = onlineDrivers.filter((d) => !busyDriverIds.has(d.id!)).length;
  const busyCount = onlineDrivers.filter((d) => busyDriverIds.has(d.id!)).length;

  return (
    <div className="md:hidden mx-3 bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2.5 touch-manipulation"
      >
        <div className="flex items-center gap-2">
          <Users size={18} className="text-emerald-600" />
          <span className="text-sm font-semibold text-gray-800">
            {onlineDrivers.length} {t('rp_drivers_online')}
          </span>
          <span className="text-xs text-gray-400">
            ({availableCount} {t('rp_available')}, {busyCount} {t('rp_busy')})
          </span>
        </div>
        {expanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>

      {expanded && (
        <div className="border-t border-gray-100 px-3 py-2 space-y-0.5 max-h-56 overflow-y-auto overscroll-contain">
          {onlineDrivers.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-3">{t('rp_no_drivers_online')}</p>
          ) : (
            onlineDrivers.map((driver) => {
              const isBusy = busyDriverIds.has(driver.id!);
              const driverRide = isBusy
                ? rides.find((r) => r.driverId === driver.id && [BuggyStatus.ASSIGNED, BuggyStatus.ARRIVING, BuggyStatus.ON_TRIP].includes(r.status))
                : null;

              return (
                <div key={driver.id} className="flex items-center justify-between py-2 min-h-[40px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isBusy ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                    <span className="text-sm font-medium text-gray-700 truncate">
                      {driver.lastName || driver.firstName || `Driver ${driver.id}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isBusy && driverRide ? (
                      <span className="text-xs text-amber-600 font-medium flex items-center gap-1">
                        <Car size={14} />
                        {driverRide.status === BuggyStatus.ON_TRIP ? t('rp_on_trip') : t('rp_assigned')}
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                        <CheckCircle size={14} />
                        {t('rp_available_status')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default MobileDriverSummary;
