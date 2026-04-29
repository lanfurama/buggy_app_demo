// Migrated from hooks/useDriverName.ts
// Fetches and caches the driver's display name by driverId.
import { useState, useEffect, useRef } from 'react';
import { BuggyStatus, RideRequest } from '../types';
import { getUserById } from '../services/rideQueryService';
import { useTranslation } from '../../../../contexts/LanguageContext';

export const useDriverName = (activeRide: RideRequest | undefined): string => {
  const { t } = useTranslation();
  const [driverName, setDriverName] = useState<string>(t('driver'));
  const cache = useRef<Record<string, string>>({});

  useEffect(() => {
    const fetchName = async () => {
      if (!activeRide) { setDriverName(t('driver')); return; }
      if (activeRide.status === BuggyStatus.SEARCHING) {
        setDriverName(`${t('driver')} (${t('finding_driver')})`); return;
      }
      if (!activeRide.driverId) {
        setDriverName(`${t('driver')} (${t('finding_driver')})`); return;
      }

      const idStr = String(activeRide.driverId);
      if (cache.current[idStr]) { setDriverName(cache.current[idStr]); return; }

      try {
        const driver = await getUserById(idStr);
        if (driver?.lastName) {
          cache.current[idStr] = driver.lastName;
          setDriverName(driver.lastName);
        } else {
          const label = {
            [BuggyStatus.ASSIGNED]: t('driver_assigned'),
            [BuggyStatus.ARRIVING]: t('driver_arriving'),
            [BuggyStatus.ON_TRIP]: t('en_route'),
          }[activeRide.status as string] ?? t('driver');
          setDriverName(`${t('driver')} (${label})`);
        }
      } catch { setDriverName(t('driver')); }
    };

    fetchName();
  }, [activeRide?.driverId, activeRide?.status, t]);

  return driverName;
};
