import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RideRequest, User, Location, BuggyStatus, UserRole } from '../../../types';
import {
  getRides,
  getRidesSync,
  updateRideStatus,
  checkDriverAvailability,
} from '../../../services/dataService';
import {
  resolveLocationCoordinates as resolveLocationCoordinatesUtil,
  calculateDistance as calculateDistanceUtil,
} from '../utils/locationUtils';
import { FleetConfig, AIAssignmentData, AIAssignmentProgress } from '../types';

export function useAutoAssign(
  rides: RideRequest[],
  users: User[],
  locations: Location[],
  fleetConfig: FleetConfig,
  maxVehicleCapacity: number,
  setRides: React.Dispatch<React.SetStateAction<RideRequest[]>>,
  setFleetConfig: React.Dispatch<React.SetStateAction<FleetConfig>>,
  getOnlineDriversCount: () => number,
) {
  const [showAIAssignment, setShowAIAssignment] = useState(false);
  const [aiAssignmentData, setAIAssignmentData] = useState<AIAssignmentData | null>(null);
  const [aiAssignmentProgress, setAIAssignmentProgress] = useState<AIAssignmentProgress>({
    isProcessing: false,
    processedCount: 0,
    totalCount: 0,
    currentRideId: null,
    results: [],
  });
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [autoAssignCountdown, setAutoAssignCountdown] = useState<number | null>(null);
  const lastAutoAssignRef = useRef<number>(0);
  const handleAutoAssignRef = useRef<((isAutoTriggered: boolean) => Promise<void>) | null>(null);
  const ridesRef = useRef<RideRequest[]>([]);
  const fleetConfigRef = useRef(fleetConfig);

  // Sync refs
  useEffect(() => { ridesRef.current = rides; }, [rides]);
  useEffect(() => { fleetConfigRef.current = fleetConfig; }, [fleetConfig]);

  // Current time tick (every 1s)
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Update auto-assign countdown every second
  useEffect(() => {
    const updateCountdown = () => {
      const pendingRides = rides.filter(
        (r) => r.status === BuggyStatus.SEARCHING,
      );
      const hasPendingRides = pendingRides.length > 0;
      const hasOnlineDrivers = getOnlineDriversCount() > 0;

      if (
        fleetConfig.autoAssignEnabled &&
        hasPendingRides &&
        hasOnlineDrivers
      ) {
        const oldestRide = pendingRides.reduce(
          (oldest, ride) => (ride.timestamp < oldest.timestamp ? ride : oldest),
          pendingRides[0],
        );

        const waitTimeSeconds = Math.floor(
          (Date.now() - oldestRide.timestamp) / 1000,
        );
        const remainingSeconds =
          fleetConfig.maxWaitTimeBeforeAutoAssign - waitTimeSeconds;

        setAutoAssignCountdown(remainingSeconds > 0 ? remainingSeconds : 0);
      } else {
        setAutoAssignCountdown(null);
      }
    };

    updateCountdown();
    const countdownInterval = setInterval(updateCountdown, 1000);
    return () => clearInterval(countdownInterval);
  }, [
    rides,
    users,
    fleetConfig.autoAssignEnabled,
    fleetConfig.maxWaitTimeBeforeAutoAssign,
    currentTime,
  ]);

  // Helper: resolve location coordinates
  const resolveLocationCoordinates = useCallback(
    (locationName: string) => resolveLocationCoordinatesUtil(locationName, locations),
    [locations],
  );

  // Helper: calculate distance
  const calculateDistance = useCallback(
    (coord1: { lat: number; lng: number }, coord2: { lat: number; lng: number }) =>
      calculateDistanceUtil(coord1, coord2),
    [],
  );

  // Calculate cost for assigning a driver to a ride
  const calculateAssignmentCost = useCallback(
    async (driver: User, ride: RideRequest): Promise<number> => {
      const driverIdStr = driver.id ? String(driver.id) : '';

      const rideDate = new Date(ride.timestamp).toISOString().split('T')[0];
      const currentTimeStr = new Date().toTimeString().substring(0, 8);
      const isScheduledAvailable = await checkDriverAvailability(driverIdStr, rideDate, currentTimeStr);

      if (!isScheduledAvailable) return 10000000;

      const driverActiveRides = rides.filter((r) => {
        const rideDriverId = r.driverId ? String(r.driverId) : '';
        return (
          rideDriverId === driverIdStr &&
          (r.status === BuggyStatus.ASSIGNED ||
            r.status === BuggyStatus.ARRIVING ||
            r.status === BuggyStatus.ON_TRIP)
        );
      });
      const isAvailable = driverActiveRides.length === 0;
      const currentRide = driverActiveRides[0];

      const waitTimeSeconds = Math.floor((Date.now() - ride.timestamp) / 1000);
      const waitTimeBonus = waitTimeSeconds * 10;

      let cost = 0;

      if (isAvailable) {
        cost = 5000;
      } else if (currentRide) {
        const now = Date.now();
        let rideDuration = 0;

        if (currentRide.status === BuggyStatus.ON_TRIP && currentRide.pickedUpAt) {
          rideDuration = now - currentRide.pickedUpAt;
        } else if (currentRide.status === BuggyStatus.ARRIVING && currentRide.confirmedAt) {
          rideDuration = now - currentRide.confirmedAt;
        } else if (currentRide.status === BuggyStatus.ASSIGNED && currentRide.confirmedAt) {
          rideDuration = now - currentRide.confirmedAt;
        }

        const rideDurationMinutes = rideDuration / (1000 * 60);

        if (rideDurationMinutes >= 5) {
          cost = 1000 - (rideDurationMinutes - 5) * 200;
          cost = Math.max(0, cost);
        } else if (rideDurationMinutes >= 3) {
          cost = 2000;
        } else {
          cost = 8000;
        }

        const dropoffCoords = resolveLocationCoordinates(currentRide.destination);
        const pickupCoords = resolveLocationCoordinates(ride.pickup);
        if (dropoffCoords && pickupCoords) {
          const chainDistance = calculateDistance(dropoffCoords, pickupCoords);
          if (chainDistance < 200) {
            cost = chainDistance - 10000;
          }
        }
      } else {
        cost = 100000;
      }

      cost -= waitTimeBonus;
      return cost;
    },
    [rides, resolveLocationCoordinates, calculateDistance],
  );

  // Main AI Auto-Assign Logic
  const handleAutoAssign = useCallback(
    async (isAutoTriggered: boolean = false) => {
      const pendingRidesList = rides.filter(
        (r) => r.status === BuggyStatus.SEARCHING,
      );
      const driverUsers = users.filter((u) => u.role === UserRole.DRIVER);
      const totalDrivers = driverUsers.length;

      if (pendingRidesList.length === 0) {
        if (!isAutoTriggered) {
          setAIAssignmentData({
            status: 'error',
            pendingRides: [],
            onlineDrivers: [],
            assignments: [],
            errorMessage: `No pending rides to assign.\n\nPending Requests: 0\nTotal Drivers: ${totalDrivers}\nOnline Drivers: ${getOnlineDriversCount()}`,
          });
          setShowAIAssignment(true);
        }
        return;
      }

      const allDrivers = driverUsers;

      if (allDrivers.length === 0) {
        if (!isAutoTriggered) {
          setAIAssignmentData({
            status: 'error',
            pendingRides: pendingRidesList,
            onlineDrivers: [],
            assignments: [],
            errorMessage: `No drivers available.\n\nPending Requests: ${pendingRidesList.length}\nTotal Drivers: 0`,
          });
          setShowAIAssignment(true);
        }
        return;
      }

      const onlineDrivers = allDrivers.filter((driver) => {
        const driverIdStr = driver.id ? String(driver.id) : '';
        const hasActiveRide = rides.some((r) => {
          const rideDriverId = r.driverId ? String(r.driverId) : '';
          return (
            rideDriverId === driverIdStr &&
            (r.status === BuggyStatus.ASSIGNED ||
              r.status === BuggyStatus.ARRIVING ||
              r.status === BuggyStatus.ON_TRIP)
          );
        });
        if (hasActiveRide) return true;

        if (driver.updatedAt) {
          const timeSinceUpdate = Date.now() - driver.updatedAt;
          if (timeSinceUpdate < 5 * 60 * 1000) return true;
        }
        return false;
      });

      const offlineDrivers = totalDrivers - onlineDrivers.length;

      if (onlineDrivers.length === 0) {
        if (!isAutoTriggered) {
          setAIAssignmentData({
            status: 'error',
            pendingRides: pendingRidesList,
            onlineDrivers: [],
            assignments: [],
            errorMessage: `All drivers are offline.\n\nPending Requests: ${pendingRidesList.length}\nTotal Drivers: ${totalDrivers}\nOffline Drivers: ${offlineDrivers}`,
          });
          setShowAIAssignment(true);
        }
        return;
      }

      if (!isAutoTriggered) {
        setAIAssignmentData({
          status: 'analyzing',
          pendingRides: pendingRidesList,
          onlineDrivers: onlineDrivers,
          assignments: [],
        });
        setShowAIAssignment(true);
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      const MAX_BUGGY_CAPACITY = maxVehicleCapacity;
      const rideGroups: Array<{ rides: RideRequest[]; totalGuests: number }> = [];

      pendingRidesList.forEach((ride) => {
        rideGroups.push({
          rides: [ride],
          totalGuests: ride.guestCount || 1,
        });
      });

      const finalRideGroups = rideGroups;

      const assignments: Array<{
        driver: User;
        rides: RideRequest[];
        cost: number;
        totalGuests: number;
      }> = [];

      const onlineDriverIds = new Set(
        onlineDrivers.map((d) => (d.id ? String(d.id) : '')),
      );

      for (const group of finalRideGroups) {
        const ride = group.rides[0];
        for (const driver of allDrivers) {
          const driverIdStr = driver.id ? String(driver.id) : '';
          if (!onlineDriverIds.has(driverIdStr)) continue;

          const cost = await calculateAssignmentCost(driver, ride);
          assignments.push({
            driver,
            rides: group.rides,
            cost,
            totalGuests: group.totalGuests,
          });
        }
      }

      // Sort assignments by cost with priority rules
      assignments.sort((a, b) => {
        const rideA = a.rides[0];
        const rideB = b.rides[0];

        if (Math.abs(a.cost - b.cost) > 100) return a.cost - b.cost;

        const waitTimeA = Date.now() - (rideA?.timestamp || 0);
        const waitTimeB = Date.now() - (rideB?.timestamp || 0);
        if (Math.abs(waitTimeA - waitTimeB) > 30000) return waitTimeB - waitTimeA;

        const driverAId = a.driver.id ? String(a.driver.id) : '';
        const driverBId = b.driver.id ? String(b.driver.id) : '';
        const activeRidesA = rides.filter((r) => {
          const rideDriverId = r.driverId ? String(r.driverId) : '';
          return rideDriverId === driverAId &&
            (r.status === BuggyStatus.ASSIGNED || r.status === BuggyStatus.ARRIVING || r.status === BuggyStatus.ON_TRIP);
        });
        const activeRidesB = rides.filter((r) => {
          const rideDriverId = r.driverId ? String(r.driverId) : '';
          return rideDriverId === driverBId &&
            (r.status === BuggyStatus.ASSIGNED || r.status === BuggyStatus.ARRIVING || r.status === BuggyStatus.ON_TRIP);
        });

        const currentRideA = activeRidesA[0];
        const currentRideB = activeRidesB[0];

        if (currentRideA && !currentRideB) return 1;
        if (!currentRideA && currentRideB) return -1;
        if (currentRideA && currentRideB) {
          const now = Date.now();
          let durationA = 0;
          let durationB = 0;

          if (currentRideA.status === BuggyStatus.ON_TRIP && currentRideA.pickedUpAt) {
            durationA = now - currentRideA.pickedUpAt;
          } else if (currentRideA.confirmedAt) {
            durationA = now - currentRideA.confirmedAt;
          }
          if (currentRideB.status === BuggyStatus.ON_TRIP && currentRideB.pickedUpAt) {
            durationB = now - currentRideB.pickedUpAt;
          } else if (currentRideB.confirmedAt) {
            durationB = now - currentRideB.confirmedAt;
          }

          if (Math.abs(durationA - durationB) > 60000) return durationB - durationA;
        }

        return a.cost - b.cost;
      });

      if (!isAutoTriggered) {
        setAIAssignmentData((prev) =>
          prev ? { ...prev, status: 'matching' } : null,
        );
        await new Promise((resolve) => setTimeout(resolve, 600));
      }

      // Greedy assignment with bulk support
      const assignedRides = new Set<string>();
      const driverAssignmentsMap = new Map<string, Array<{
        rides: RideRequest[];
        cost: number;
        isChainTrip?: boolean;
        totalGuests: number;
      }>>();

      for (const assignment of assignments) {
        const ride = assignment.rides[0];
        if (assignedRides.has(ride.id)) continue;

        const driverId = assignment.driver.id ? String(assignment.driver.id) : '';
        if (!driverAssignmentsMap.has(driverId)) {
          driverAssignmentsMap.set(driverId, []);
        }
        driverAssignmentsMap.get(driverId)!.push(assignment);
      }

      const finalAssignments: Array<{
        driver: User;
        rides: RideRequest[];
        cost: number;
        isChainTrip?: boolean;
        totalGuests: number;
      }> = [];

      for (const [driverId, driverRideAssignments] of driverAssignmentsMap.entries()) {
        const driver = allDrivers.find((d) => (d.id ? String(d.id) : '') === driverId);
        if (!driver) continue;

        const driverActiveRides = rides.filter((r) => {
          const rideDriverId = r.driverId ? String(r.driverId) : '';
          return (
            rideDriverId === driverId &&
            (r.status === BuggyStatus.ASSIGNED ||
              r.status === BuggyStatus.ARRIVING ||
              r.status === BuggyStatus.ON_TRIP)
          );
        });

        const activeRidesGuestCount = driverActiveRides.reduce(
          (sum, r) => sum + (r.guestCount || 1),
          0,
        );

        driverRideAssignments.sort((a, b) => a.cost - b.cost);

        const ridesToAssign: RideRequest[] = [];
        let totalGuestsToAssign = 0;
        let hasChainTrip = false;

        for (const assignment of driverRideAssignments) {
          const ride = assignment.rides[0];
          if (assignedRides.has(ride.id)) continue;

          const isBusy = driverActiveRides.length > 0;
          if (isBusy) {
            if (assignment.cost > -5000) continue;
            hasChainTrip = true;
          }

          const newTotalGuests = activeRidesGuestCount + totalGuestsToAssign + assignment.totalGuests;
          if (newTotalGuests > MAX_BUGGY_CAPACITY) continue;

          ridesToAssign.push(ride);
          totalGuestsToAssign += assignment.totalGuests;
          assignedRides.add(ride.id);
        }

        if (ridesToAssign.length > 0) {
          const bestCost = driverRideAssignments.find((a) => ridesToAssign.includes(a.rides[0]))?.cost || 0;
          finalAssignments.push({
            driver,
            rides: ridesToAssign,
            cost: bestCost,
            isChainTrip: hasChainTrip,
            totalGuests: totalGuestsToAssign,
          });
        }
      }

      // Display assignments
      const displayAssignments = finalAssignments.flatMap((assignment) =>
        assignment.rides.map((ride) => {
          const pickupCoords = resolveLocationCoordinates(ride.pickup);
          const destinationCoords = resolveLocationCoordinates(ride.destination);
          return {
            driver: assignment.driver,
            ride,
            cost: assignment.cost,
            isChainTrip: assignment.isChainTrip,
            pickupLat: pickupCoords?.lat,
            pickupLng: pickupCoords?.lng,
            destinationLat: destinationCoords?.lat,
            destinationLng: destinationCoords?.lng,
          };
        }),
      );

      if (!isAutoTriggered) {
        setAIAssignmentData((prev) =>
          prev ? { ...prev, status: 'matching', assignments: displayAssignments } : null,
        );
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // Execute assignments
      let assignmentCount = 0;
      for (const { driver, rides: assignRides } of finalAssignments) {
        for (const ride of assignRides) {
          try {
            await updateRideStatus(ride.id, BuggyStatus.ASSIGNED, driver.id, 5);
            assignmentCount++;
          } catch (error) {
            console.error(`Failed to assign ride ${ride.id} to driver ${driver.id}:`, error);
          }
        }
      }

      if (!isAutoTriggered) {
        setAIAssignmentData((prev) =>
          prev ? { ...prev, status: 'completed' } : null,
        );
      } else {
        if (assignmentCount > 0) {
          console.log(`[Auto-Assign] Successfully auto-assigned ${assignmentCount} ride(s)`);
        }
      }

      // Refresh rides
      try {
        const refreshedRides = await getRides();
        setRides(refreshedRides);
      } catch (error) {
        console.error('Failed to refresh rides after assignment:', error);
        setRides(getRidesSync());
      }
    },
    [rides, users, locations, calculateAssignmentCost, resolveLocationCoordinates, maxVehicleCapacity, getOnlineDriversCount],
  );

  // Update ref whenever handleAutoAssign changes
  useEffect(() => {
    handleAutoAssignRef.current = handleAutoAssign;
  }, [handleAutoAssign]);

  // Main auto-assign interval
  useEffect(() => {
    if (!fleetConfig.autoAssignEnabled) return;

    const checkAndAutoAssign = async () => {
      const currentRides = ridesRef.current;
      const currentFleetConfig = fleetConfigRef.current;

      const pendingRides = currentRides.filter(
        (r) => r.status === BuggyStatus.SEARCHING,
      );

      if (pendingRides.length === 0) return;

      const now = Date.now();
      if (now - lastAutoAssignRef.current < 10000) return;

      const ridesToAutoAssign = pendingRides.filter((ride) => {
        const waitTime = Math.floor((now - ride.timestamp) / 1000);
        return waitTime >= currentFleetConfig.maxWaitTimeBeforeAutoAssign;
      });

      if (ridesToAutoAssign.length > 0) {
        lastAutoAssignRef.current = now;

        setAIAssignmentProgress({
          isProcessing: true,
          processedCount: 0,
          totalCount: ridesToAutoAssign.length,
          currentRideId: ridesToAutoAssign[0]?.id || null,
          results: [],
        });

        if (handleAutoAssignRef.current) {
          await handleAutoAssignRef.current(true);
        }

        setTimeout(() => {
          setAIAssignmentProgress({
            isProcessing: false,
            processedCount: ridesToAutoAssign.length,
            totalCount: ridesToAutoAssign.length,
            currentRideId: null,
            results: [],
          });
        }, 2000);
      }
    };

    const autoAssignInterval = setInterval(checkAndAutoAssign, 5000);
    checkAndAutoAssign();

    return () => clearInterval(autoAssignInterval);
  }, [fleetConfig.autoAssignEnabled]);

  return {
    showAIAssignment,
    setShowAIAssignment,
    aiAssignmentData,
    setAIAssignmentData,
    aiAssignmentProgress,
    currentTime,
    autoAssignCountdown,
    handleAutoAssign,
  };
}
