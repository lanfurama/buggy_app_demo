import logger from "../../utils/logger.js";
import { extractRoomNumber } from "./extractRoomNumber.js";
import { findClosestLocation } from "./findClosestLocation.js";

type LocationEntry = { id?: string; name: string; type?: string };

export const parseRideRequestFallback = (
  input: string,
  locations: LocationEntry[]
): any => {
  const normalizedInput = input.toLowerCase().replace(/\s+/g, " ").trim();
  const result: any = { guestCount: 1 };

  const roomNumber = extractRoomNumber(input);
  if (roomNumber) result.roomNumber = roomNumber;

  const findLocationInText = (text: string): string | null => {
    if (!text) return null;
    const match = findClosestLocation(text, locations);
    return match ? match.name : null;
  };

  const dirRegex = /(?:\s|^)(to|go to|\u0111i|\u0111\u1EBFn|t\u1EDBi|ra)(?:\s|$)/i;
  const toSplit = normalizedInput.split(dirRegex);

  if (toSplit.length >= 3) {
    const fromPart = toSplit[0];
    const toPart = toSplit.slice(2).join(" ");

    const destMatch = findLocationInText(toPart);
    if (destMatch) result.destination = destMatch;

    const pickupMatch = findLocationInText(fromPart);
    if (pickupMatch && pickupMatch !== destMatch) {
      if (pickupMatch !== result.roomNumber) {
        result.pickup = pickupMatch;
      }
    }
  } else {
    const foundLocation = findLocationInText(normalizedInput);
    if (foundLocation) result.destination = foundLocation;
  }

  if (!result.pickup) {
    if (result.roomNumber) {
      result.pickup = result.roomNumber;
    } else if (result.destination) {
      result.pickup = "Reception";
    }
  }

  if (result.pickup === result.destination) {
    if (result.roomNumber) result.pickup = result.roomNumber;
    else result.pickup = "Reception";
  }

  const guestMatch = normalizedInput.match(/\b(\d+)\s*(khách|người|guest|people|pax)\b/i);
  if (guestMatch) result.guestCount = parseInt(guestMatch[1]);

  logger.debug("[AI Parse] Fallback result", { result });
  return result;
};
