// Shared ride-merging logic used by Reception and Driver portals.
// Lives in services/ (not inside any feature module) so consumers don't
// reach across module boundaries.

import { RideRequest, BuggyStatus, RouteSegment } from '../types';

type Coord = { lat: number; lng: number };

/**
 * Check if two rides can be combined into a single shared trip.
 * @param maxCapacity Max passengers per vehicle (from average vehicle capacity)
 * @returns true if both rides are SEARCHING and combined guests fit
 */
export const canCombineRides = (
  ride1: RideRequest,
  ride2: RideRequest,
  maxCapacity: number
): boolean => {
  if (ride1.destination !== 'TBD' && ride1.pickup === ride1.destination) return false;
  if (ride2.destination !== 'TBD' && ride2.pickup === ride2.destination) return false;

  const totalGuests = (ride1.guestCount || 1) + (ride2.guestCount || 1);
  return (
    totalGuests <= maxCapacity &&
    ride1.status === BuggyStatus.SEARCHING &&
    ride2.status === BuggyStatus.SEARCHING
  );
};

/**
 * Calculate optimal merged route for two rides.
 * Uses brute-force permutation (TSP) over the 4 stops with a pickup-before-destination
 * constraint. Acceptable since N=4.
 */
export const calculateOptimalMergeRoute = (
  ride1: RideRequest,
  ride2: RideRequest,
  resolveLocationCoordinates: (locationName: string) => Coord | null,
  calculateDistance: (a: Coord, b: Coord) => number,
  driverPosition?: Coord | null
): {
  pickup: string;
  destination: string;
  routePath: string[];
  segments: RouteSegment[];
  isChainTrip: boolean;
} => {
  const getLocationCoords = (locationName: string) => {
    const coords = resolveLocationCoordinates(locationName);
    return coords
      ? { lat: coords.lat, lng: coords.lng }
      : { lat: undefined as number | undefined, lng: undefined as number | undefined };
  };

  const ride1HasDest = ride1.destination !== 'TBD';
  const ride2HasDest = ride2.destination !== 'TBD';

  // Any TBD destination → pickup-only merge (driver decides destination later)
  if (!ride1HasDest || !ride2HasDest) {
    // Order pickups by driver proximity or timestamp
    let firstRide = ride1.timestamp <= ride2.timestamp ? ride1 : ride2;
    let secondRide = ride1.timestamp <= ride2.timestamp ? ride2 : ride1;

    const pickup1Coords = getLocationCoords(ride1.pickup);
    const pickup2Coords = getLocationCoords(ride2.pickup);

    if (driverPosition && pickup1Coords?.lat != null && pickup2Coords?.lat != null) {
      const dist1 = calculateDistance(driverPosition, { lat: pickup1Coords.lat!, lng: pickup1Coords.lng! });
      const dist2 = calculateDistance(driverPosition, { lat: pickup2Coords.lat!, lng: pickup2Coords.lng! });
      firstRide = dist1 <= dist2 ? ride1 : ride2;
      secondRide = dist1 <= dist2 ? ride2 : ride1;
    }

    const firstPickupCoords = getLocationCoords(firstRide.pickup);
    const secondPickupCoords = getLocationCoords(secondRide.pickup);

    // Determine final destination: use whichever ride has a real destination, or TBD
    const finalDest = ride1HasDest ? ride1.destination : ride2HasDest ? ride2.destination : 'TBD';

    const routePath = firstRide.pickup === secondRide.pickup
      ? [firstRide.pickup, ...(finalDest !== 'TBD' ? [finalDest] : [])]
      : [firstRide.pickup, secondRide.pickup, ...(finalDest !== 'TBD' ? [finalDest] : [])];

    const segments: RouteSegment[] = [];

    if (firstRide.pickup === secondRide.pickup) {
      // Same pickup — single segment (or no segment if no dest)
      if (finalDest !== 'TBD') {
        const destCoords = getLocationCoords(finalDest);
        segments.push({
          from: firstRide.pickup,
          to: finalDest,
          fromLat: firstPickupCoords.lat,
          fromLng: firstPickupCoords.lng,
          toLat: destCoords.lat,
          toLng: destCoords.lng,
          onBoard: [
            { name: firstRide.guestName || 'Guest', roomNumber: firstRide.roomNumber, count: firstRide.guestCount || 1 },
            { name: secondRide.guestName || 'Guest', roomNumber: secondRide.roomNumber, count: secondRide.guestCount || 1 },
          ],
        });
      } else {
        segments.push({
          from: firstRide.pickup,
          to: 'TBD',
          fromLat: firstPickupCoords.lat,
          fromLng: firstPickupCoords.lng,
          onBoard: [
            { name: firstRide.guestName || 'Guest', roomNumber: firstRide.roomNumber, count: firstRide.guestCount || 1 },
            { name: secondRide.guestName || 'Guest', roomNumber: secondRide.roomNumber, count: secondRide.guestCount || 1 },
          ],
        });
      }
    } else {
      // Different pickups — pick up first, then second
      segments.push({
        from: firstRide.pickup,
        to: secondRide.pickup,
        fromLat: firstPickupCoords.lat,
        fromLng: firstPickupCoords.lng,
        toLat: secondPickupCoords.lat,
        toLng: secondPickupCoords.lng,
        onBoard: [
          { name: firstRide.guestName || 'Guest', roomNumber: firstRide.roomNumber, count: firstRide.guestCount || 1 },
        ],
      });
      if (finalDest !== 'TBD') {
        const destCoords = getLocationCoords(finalDest);
        segments.push({
          from: secondRide.pickup,
          to: finalDest,
          fromLat: secondPickupCoords.lat,
          fromLng: secondPickupCoords.lng,
          toLat: destCoords.lat,
          toLng: destCoords.lng,
          onBoard: [
            { name: firstRide.guestName || 'Guest', roomNumber: firstRide.roomNumber, count: firstRide.guestCount || 1 },
            { name: secondRide.guestName || 'Guest', roomNumber: secondRide.roomNumber, count: secondRide.guestCount || 1 },
          ],
        });
      } else {
        segments.push({
          from: secondRide.pickup,
          to: 'TBD',
          fromLat: secondPickupCoords.lat,
          fromLng: secondPickupCoords.lng,
          onBoard: [
            { name: firstRide.guestName || 'Guest', roomNumber: firstRide.roomNumber, count: firstRide.guestCount || 1 },
            { name: secondRide.guestName || 'Guest', roomNumber: secondRide.roomNumber, count: secondRide.guestCount || 1 },
          ],
        });
      }
    }

    return {
      pickup: firstRide.pickup,
      destination: finalDest,
      routePath,
      segments,
      isChainTrip: false,
    };
  }

  // Same route: collapse into a single segment carrying both guests
  if (
    ride1.pickup === ride2.pickup &&
    ride1.destination === ride2.destination
  ) {
    const pickupCoords = getLocationCoords(ride1.pickup);
    const destCoords = getLocationCoords(ride1.destination);
    return {
      pickup: ride1.pickup,
      destination: ride1.destination,
      routePath: [ride1.pickup, ride1.destination],
      segments: [
        {
          from: ride1.pickup,
          to: ride1.destination,
          fromLat: pickupCoords.lat,
          fromLng: pickupCoords.lng,
          toLat: destCoords.lat,
          toLng: destCoords.lng,
          onBoard: [
            {
              name: ride1.guestName || 'Guest',
              roomNumber: ride1.roomNumber,
              count: ride1.guestCount || 1,
            },
            {
              name: ride2.guestName || 'Guest',
              roomNumber: ride2.roomNumber,
              count: ride2.guestCount || 1,
            },
          ],
        },
      ],
      isChainTrip: false,
    };
  }

  const pickup1Coords = getLocationCoords(ride1.pickup);
  const dest1Coords = getLocationCoords(ride1.destination);
  const pickup2Coords = getLocationCoords(ride2.pickup);
  const dest2Coords = getLocationCoords(ride2.destination);

  // Missing coordinates → fall back to time-ordered chain
  if (
    !pickup1Coords?.lat ||
    !dest1Coords?.lat ||
    !pickup2Coords?.lat ||
    !dest2Coords?.lat
  ) {
    let baseRide = ride1.timestamp <= ride2.timestamp ? ride1 : ride2;
    let otherRide = ride1.timestamp <= ride2.timestamp ? ride2 : ride1;

    // If we have driver position and at least both pickup coords, pick nearest pickup first
    if (driverPosition && pickup1Coords?.lat != null && pickup2Coords?.lat != null) {
      const dist1 = calculateDistance(driverPosition, { lat: pickup1Coords.lat!, lng: pickup1Coords.lng! });
      const dist2 = calculateDistance(driverPosition, { lat: pickup2Coords.lat!, lng: pickup2Coords.lng! });
      baseRide = dist1 <= dist2 ? ride1 : ride2;
      otherRide = dist1 <= dist2 ? ride2 : ride1;
    }
    return {
      pickup: baseRide.pickup,
      destination: otherRide.destination,
      routePath: [
        baseRide.pickup,
        baseRide.destination,
        otherRide.pickup,
        otherRide.destination,
      ],
      segments: [
        {
          from: baseRide.pickup,
          to: baseRide.destination,
          onBoard: [
            {
              name: baseRide.guestName,
              roomNumber: baseRide.roomNumber,
              count: baseRide.guestCount || 1,
            },
          ],
        },
        {
          from: otherRide.pickup,
          to: otherRide.destination,
          onBoard: [
            {
              name: otherRide.guestName,
              roomNumber: otherRide.roomNumber,
              count: otherRide.guestCount || 1,
            },
          ],
        },
      ],
      isChainTrip: false,
    };
  }

  const getDistance = (from: string, to: string): number => {
    const fromCoords = getLocationCoords(from);
    const toCoords = getLocationCoords(to);
    if (!fromCoords?.lat || !toCoords?.lat) return Infinity;
    return calculateDistance(
      { lat: fromCoords.lat, lng: fromCoords.lng },
      { lat: toCoords.lat, lng: toCoords.lng }
    );
  };

  const allPoints = Array.from(
    new Set([ride1.pickup, ride1.destination, ride2.pickup, ride2.destination])
  );

  // Brute-force permutations — fine for N=4, enumerates O(N!).
  const permutations = (arr: string[]): string[][] => {
    if (arr.length === 0) return [[]];
    const first = arr[0];
    const rest = arr.slice(1);
    const permsWithoutFirst = permutations(rest);
    const allPermutations: string[][] = [];
    permsWithoutFirst.forEach((perm) => {
      for (let i = 0; i <= perm.length; i++) {
        const permWithFirst = [...perm.slice(0, i), first, ...perm.slice(i)];
        allPermutations.push(permWithFirst);
      }
    });
    return allPermutations;
  };

  let bestRoute: string[] = [];
  let minDistance = Infinity;

  permutations(allPoints).forEach((route) => {
    // Pickup must come before destination for both rides
    if (
      route.indexOf(ride1.pickup) > route.indexOf(ride1.destination) ||
      route.indexOf(ride2.pickup) > route.indexOf(ride2.destination)
    ) {
      return;
    }

    let currentDistance = 0;

    // Include distance from driver position to first stop
    if (driverPosition) {
      const firstStopCoords = getLocationCoords(route[0]);
      if (firstStopCoords?.lat != null && firstStopCoords?.lng != null) {
        currentDistance += calculateDistance(driverPosition, {
          lat: firstStopCoords.lat,
          lng: firstStopCoords.lng,
        });
      }
    }

    for (let i = 0; i < route.length - 1; i++) {
      currentDistance += getDistance(route[i], route[i + 1]);
    }

    if (currentDistance < minDistance) {
      minDistance = currentDistance;
      bestRoute = route;
    }
  });

  const segments: RouteSegment[] = [];
  if (bestRoute.length > 1) {
    let guest1OnBoard = false;
    let guest2OnBoard = false;
    for (let i = 0; i < bestRoute.length - 1; i++) {
      const from = bestRoute[i];
      const to = bestRoute[i + 1];

      if (from === ride1.pickup) guest1OnBoard = true;
      if (from === ride2.pickup) guest2OnBoard = true;

      const onBoard: RouteSegment['onBoard'] = [];
      if (guest1OnBoard)
        onBoard.push({
          name: ride1.guestName,
          roomNumber: ride1.roomNumber,
          count: ride1.guestCount || 1,
        });
      if (guest2OnBoard)
        onBoard.push({
          name: ride2.guestName,
          roomNumber: ride2.roomNumber,
          count: ride2.guestCount || 1,
        });

      segments.push({ from, to, onBoard });

      if (to === ride1.destination) guest1OnBoard = false;
      if (to === ride2.destination) guest2OnBoard = false;
    }
  }

  return {
    pickup: bestRoute[0] || ride1.pickup,
    destination: bestRoute[bestRoute.length - 1] || ride1.destination,
    routePath: bestRoute,
    segments,
    isChainTrip:
      ride1.destination === ride2.pickup ||
      ride2.destination === ride1.pickup,
  };
};
