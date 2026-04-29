import { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '../../../services/apiClient';
import { RideRequest, BuggyStatus } from '../../../types';
import { GuestInfo } from '../types';

export function useGuestInfoCache(rides: RideRequest[]) {
  const [guestInfoCache, setGuestInfoCache] = useState<Record<string, GuestInfo>>({});
  const guestInfoCacheRef = useRef(guestInfoCache);
  guestInfoCacheRef.current = guestInfoCache;

  // Load guest information for active rides
  useEffect(() => {
    const loadGuestInfo = async () => {
      const activeRides = rides.filter(
        (r) =>
          r.status === BuggyStatus.ASSIGNED ||
          r.status === BuggyStatus.ARRIVING ||
          r.status === BuggyStatus.ON_TRIP,
      );

      const roomNumbers = [...new Set(activeRides.map((r) => r.roomNumber))];

      // Filter out merged ride room numbers (contain '+') and only keep valid room numbers
      const validRoomNumbers = roomNumbers.filter((roomNum) => {
        const roomNumStr = String(roomNum);
        if (roomNumStr.includes('+')) return false;
        if (isNaN(Number(roomNumStr))) return false;
        return true;
      });

      // Load guest info for rooms that we don't have in cache
      const roomsToLoad = validRoomNumbers.filter(
        (roomNum) => !guestInfoCache[roomNum],
      );

      if (roomsToLoad.length === 0) return;

      const loadPromises = roomsToLoad.map(async (roomNumber) => {
        try {
          const guestData = await apiClient.get<any>(
            `/users/room/${roomNumber}`,
          );
          if (guestData && guestData.role === 'GUEST') {
            return {
              roomNumber,
              guestInfo: {
                last_name: guestData.last_name,
                villa_type: guestData.villa_type,
              },
            };
          }
        } catch (error: any) {
          if (error?.message !== 'User not found') {
            console.error(
              `Failed to load guest info for room ${roomNumber}:`,
              error,
            );
          }
        }
        return null;
      });

      const results = await Promise.all(loadPromises);
      const newGuestInfo: Record<string, GuestInfo> = {};

      results.forEach((result) => {
        if (result && result.roomNumber) {
          newGuestInfo[String(result.roomNumber)] = result.guestInfo;
        }
      });

      if (Object.keys(newGuestInfo).length > 0) {
        setGuestInfoCache((prev) => ({ ...prev, ...newGuestInfo }));
      }
    };

    loadGuestInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rides]);

  const lookupGuestByRoom = useCallback(
    async (roomNumber: string): Promise<GuestInfo | null> => {
      if (!roomNumber || roomNumber.includes('+')) return null;

      const cached = guestInfoCacheRef.current[roomNumber];
      if (cached) return cached;

      try {
        const guestData = await apiClient.get<any>(
          `/users/room/${encodeURIComponent(roomNumber)}`,
        );
        if (guestData && guestData.role === 'GUEST') {
          const info: GuestInfo = {
            last_name: String(guestData.last_name ?? guestData.lastName ?? '').trim(),
            villa_type: guestData.villa_type ?? guestData.villaType ?? null,
          };
          setGuestInfoCache((prev) => ({ ...prev, [roomNumber]: info }));
          return info;
        }
      } catch {
        // No guest for room
      }
      return null;
    },
    [],
  );

  return { guestInfoCache, setGuestInfoCache, guestInfoCacheRef, lookupGuestByRoom };
}
